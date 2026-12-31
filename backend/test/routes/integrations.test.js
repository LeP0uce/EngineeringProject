import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { createApp } from '../../src/app.js'
import { hashPassword } from '../../src/auth/password.js'
import { pool, resetDb } from '../db.js'
import { startWebhookServer } from '../webhook-server.js'

// Pas de vraie attente entre les tentatives : les délais sont vérifiés dans webhook-client.test.js.
vi.mock('node:timers/promises', () => ({ setTimeout: async () => {} }))

const SECRET = 'un-secret-de-test-1234'
const EMAIL = 'marc@referow.test'
const PASSWORD = 'mot-de-passe-de-test'
const app = createApp()
let hook
let agent

beforeAll(async () => {
  hook = await startWebhookServer()
})
beforeEach(async () => {
  await resetDb()
  hook.reset()
  await pool.query('INSERT INTO users (email, password_hash) VALUES ($1, $2)', [EMAIL, await hashPassword(PASSWORD)])
  agent = request.agent(app)
  await agent.post('/api/auth/login').send({ email: EMAIL, password: PASSWORD }).expect(200)
})
afterAll(async () => {
  await hook.close()
  await pool.end()
})

const createIntegration = (body = {}) =>
  agent.post('/api/integrations').send({ name: 'n8n', url: hook.url, secret: SECRET, ...body })

// Communauté de contacts fictifs : [{ email, linkedinUrl }]
async function createCommunity(people) {
  const { rows: [community] } = await pool.query(
    `INSERT INTO communities (slug, name) VALUES ('dsi-banque', 'DSI Banque & Assurance') RETURNING id`,
  )
  const { rows } = await pool.query(
    `INSERT INTO contacts (dedup_key, first_name, last_name, email, linkedin_url)
     SELECT 'test:' || n, 'Prénom' || n, 'Nom' || n, email, url
     FROM unnest($1::text[], $2::text[]) WITH ORDINALITY AS t(email, url, n) RETURNING id, email`,
    [people.map((p) => p.email ?? null), people.map((p) => p.linkedinUrl ?? null)],
  )
  await pool.query('INSERT INTO community_contacts SELECT $1, unnest($2::uuid[])', [community.id, rows.map((r) => r.id)])
  return { id: community.id, contacts: rows }
}

const people = (n) => Array.from({ length: n }, (_, i) => ({ email: `p${i}@exemple.test` }))

async function send(members) {
  const integration = (await createIntegration()).body
  const community = await createCommunity(members)
  const res = await agent.post(`/api/communities/${community.id}/sends`).send({ integrationId: integration.id })
  return { res, community, integration }
}

describe('Session', () => {
  test.each([
    ['get', '/api/integrations'],
    ['post', '/api/integrations'],
    ['delete', '/api/integrations/x'],
    ['post', '/api/integrations/x/test'],
    ['post', '/api/communities/x/sends'],
    ['get', '/api/sends'],
    ['get', '/api/auth/me'],
  ])('%s %s exige une connexion', async (method, path) => {
    const res = await request(app)[method](path)
    expect(res.status).toBe(401)
    expect(res.body.error.code).toBe('UNAUTHENTICATED')
  })

  test('refuse un mauvais mot de passe et un compte inconnu avec le même message', async () => {
    const wrong = await request(app).post('/api/auth/login').send({ email: EMAIL, password: 'faux' })
    const unknown = await request(app).post('/api/auth/login').send({ email: 'x@referow.test', password: 'faux' })
    expect(wrong.status).toBe(401)
    expect(unknown.body).toEqual(wrong.body)
  })

  test('la déconnexion ferme la session', async () => {
    expect((await agent.get('/api/auth/me')).body.user.email).toBe(EMAIL)
    await agent.post('/api/auth/logout').expect(204)
    await agent.get('/api/integrations').expect(401)
  })
})

describe('Intégrations', () => {
  test('crée une intégration, chiffrée en base et masquée dans les réponses', async () => {
    const res = await createIntegration()
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ type: 'webhook', name: 'n8n', host: hook.host, secret: '••••••••1234' })

    const list = await agent.get('/api/integrations')
    expect(list.body.items).toEqual([res.body])
    for (const { text } of [res, list]) {
      expect(text).not.toContain(SECRET)
      expect(text).not.toContain('/webhook/referow')
    }
    const { rows } = await pool.query('SELECT * FROM integrations')
    expect(JSON.stringify(rows)).not.toContain(SECRET)
    expect(JSON.stringify(rows)).not.toContain('localhost')
  })

  test.each([
    'https://127.0.0.1/hook', 'https://10.0.0.8/hook', 'https://192.168.1.1/hook', 'https://169.254.169.254/latest/meta-data',
    'https://[::1]/hook', 'https://[fe80::1]/hook', 'https://localhost/hook', 'http://exemple.test/hook',
  ])("refuse l'URL %s", async (url) => {
    const res = await createIntegration({ url })
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('UNSAFE_URL')
    expect((await pool.query('SELECT 1 FROM integrations')).rowCount).toBe(0)
  })

  test.each([{ name: ' ' }, { secret: 'court' }, { secret: 'avec un\r\nretour à la ligne' }, { url: '' }])(
    'refuse %j',
    async (body) => {
      const res = await createIntegration(body)
      expect(res.status).toBe(400)
      expect(res.body.error.code).toBe('INVALID_BODY')
    },
  )

  test("l'événement de test arrive sans remplir l'historique", async () => {
    const { id } = (await createIntegration()).body
    const res = await agent.post(`/api/integrations/${id}/test`)
    expect(res.body).toMatchObject({ ok: true, httpStatus: 200, attempts: 1 })
    expect(hook.requests[0].body.event).toBe('integration.test')
    expect(hook.requests[0].headers['x-referow-secret']).toBe(SECRET)
    expect((await agent.get('/api/sends')).body.items).toEqual([])
  })

  test("la suppression conserve l'historique", async () => {
    const { integration } = await send(people(1))
    await agent.delete(`/api/integrations/${integration.id}`).expect(204)
    await agent.delete(`/api/integrations/${integration.id}`).expect(404)
    expect((await agent.get('/api/sends')).body.items[0].destination).toEqual({ name: 'n8n', host: hook.host })
  })
})

describe("Envoi d'une communauté", () => {
  test("envoie les contacts et enregistre l'envoi dans l'historique", async () => {
    const { res, community } = await send(people(3))
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({
      method: 'POST',
      destination: { name: 'n8n', host: hook.host },
      community: { name: 'DSI Banque & Assurance' },
      contactCount: 3,
      summary: { sent: 3, ignored: 0, errors: 0 },
      status: 'réussi',
      httpStatus: 200,
      responseExcerpt: 'ok',
      attempts: 1,
      error: null,
    })
    expect(hook.requests[0].body).toMatchObject({ event: 'community.sent', community: { slug: 'dsi-banque', size: 3 } })
    expect(hook.requests[0].headers['x-referow-delivery']).toBe(res.body.id)

    expect((await agent.get('/api/sends?limit=20')).body.items).toEqual([res.body])
    const { rows } = await pool.query('SELECT contact_ids FROM sends')
    expect(rows[0].contact_ids.toSorted()).toEqual(community.contacts.map((c) => c.id).toSorted())
  })

  test('exclut les oppositions (email ou profil) et les contacts sans email ni profil', async () => {
    await pool.query(`INSERT INTO oppositions (email, linkedin_key) VALUES
      ('oppose@exemple.test', NULL), (NULL, 'linkedin.com/in/oppose-fictif')`)
    const { res, community } = await send([
      { email: 'garde@exemple.test' },
      { linkedinUrl: 'https://www.linkedin.com/in/garde-fictif/' },
      { email: 'Oppose@Exemple.test' },
      { email: 'autre@exemple.test', linkedinUrl: 'https://fr.linkedin.com/in/Oppose-Fictif/?trk=x' },
      {},
    ])
    expect(res.body).toMatchObject({ contactCount: 2, summary: { sent: 2, ignored: 3, errors: 0 } })
    const names = hook.requests[0].body.contacts.map((c) => c.firstName).toSorted()
    expect(names).toEqual(['Prénom1', 'Prénom2'])
    const { rows } = await pool.query('SELECT contact_ids FROM sends')
    expect(rows[0].contact_ids.toSorted()).toEqual(community.contacts.slice(0, 2).map((c) => c.id).toSorted())
  })

  test('fige la liste avant le premier appel', async () => {
    let frozen
    hook.respond = () => {
      frozen = pool.query('SELECT status, contact_ids FROM sends')
      return { status: 200 }
    }
    await send(people(2))
    const { rows } = await frozen
    expect(rows).toHaveLength(1)
    expect(rows[0].contact_ids).toHaveLength(2)
  })

  test('transmet les tags validés, pas ceux qui restent à vérifier', async () => {
    const integration = (await createIntegration()).body
    const community = await createCommunity(people(1))
    await pool.query(`INSERT INTO tags (dimension, value) VALUES ('fonction', 'IT / DSI'), ('niveau', 'Décideur')`)
    await pool.query(
      `INSERT INTO contact_tags (contact_id, tag_id, source, status)
       SELECT $1, id, 'ia', CASE dimension WHEN 'fonction' THEN 'valide' ELSE 'a_verifier' END FROM tags`,
      [community.contacts[0].id],
    )
    await agent.post(`/api/communities/${community.id}/sends`).send({ integrationId: integration.id }).expect(201)
    expect(hook.requests[0].body.contacts[0].tags).toEqual({ fonction: 'IT / DSI', niveau: '', secteur: '', typeEmail: '' })
  })

  test('découpe au-delà de 500 contacts, avec le même identifiant de livraison', async () => {
    const { res } = await send(people(1100))
    expect(res.body).toMatchObject({ status: 'réussi', attempts: 3, summary: { sent: 1100, errors: 0 } })
    expect(hook.requests.map((r) => r.body.contacts.length)).toEqual([500, 500, 100])
    expect(hook.requests.map((r) => r.body.batch.index)).toEqual([1, 2, 3])
    expect(new Set(hook.requests.map((r) => r.headers['x-referow-delivery']))).toEqual(new Set([res.body.id]))
  })

  test("s'arrête au premier lot refusé et garde un bilan exact", async () => {
    hook.respond = (n) => ({ status: n === 1 ? 400 : 200 })
    const { res } = await send(people(1100))
    expect(hook.requests).toHaveLength(2)
    expect(res.body).toMatchObject({ status: 'échec', httpStatus: 400, summary: { sent: 500, ignored: 0, errors: 600 } })
  })

  test('fait 3 tentatives sur une erreur 500 et enregistre l’échec', async () => {
    hook.respond = () => ({ status: 500, body: 'panne' })
    const { res } = await send(people(2))
    expect(hook.requests).toHaveLength(3)
    expect(res.status).toBe(201)
    const [item] = (await agent.get('/api/sends')).body.items
    expect(item).toMatchObject({
      status: 'échec', httpStatus: 500, attempts: 3, responseExcerpt: 'panne', summary: { sent: 0, errors: 2 },
      error: "L'outil a répondu avec le code HTTP 500.",
    })
  })

  test('ne réessaie pas sur une erreur 400', async () => {
    hook.respond = () => ({ status: 400 })
    const { res } = await send(people(2))
    expect(hook.requests).toHaveLength(1)
    expect(res.body).toMatchObject({ status: 'échec', httpStatus: 400, attempts: 1 })
  })

  test("n'appelle pas l'outil s'il n'y a personne à transmettre", async () => {
    const { res } = await send([{}])
    expect(res.status).toBe(422)
    expect(res.body.error.code).toBe('NOTHING_TO_SEND')
    expect(hook.requests).toHaveLength(0)
    expect((await agent.get('/api/sends')).body.items).toEqual([])
  })

  test('404 si la communauté ou l’intégration est inconnue', async () => {
    const id = '00000000-0000-4000-8000-000000000000'
    const integration = (await createIntegration()).body
    const community = await createCommunity(people(1))
    expect((await agent.post(`/api/communities/${id}/sends`).send({ integrationId: integration.id })).body.error.code).toBe('COMMUNITY_NOT_FOUND')
    expect((await agent.post(`/api/communities/${community.id}/sends`).send({ integrationId: id })).body.error.code).toBe('INTEGRATION_NOT_FOUND')
  })

  test("l'historique respecte la limite, le plus récent d'abord", async () => {
    const { community, integration } = await send(people(1))
    const second = await agent.post(`/api/communities/${community.id}/sends`).send({ integrationId: integration.id })
    const { items } = (await agent.get('/api/sends?limit=1')).body
    expect(items.map((s) => s.id)).toEqual([second.body.id])
  })
})
