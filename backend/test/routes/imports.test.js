import request from 'supertest'
import { afterAll, beforeEach, describe, expect, test } from 'vitest'
import { createApp } from '../../src/app.js'
import { pool, resetDb } from '../db.js'

const app = createApp()

const HEADER = 'First Name,Last Name,URL,Email Address,Company,Position,Connected On'
const LINES = [
  'Camille,Laurent,https://www.linkedin.com/in/camille-laurent,c.laurent@banque-horizon.fr,Banque Horizon,Directrice des SI,12 Mar 2021',
  'Thomas,Nguyen,https://www.linkedin.com/in/thomas-nguyen,,Finéo Assurances,Head of Data,03 Jan 2019',
  'Camille,Laurent,https://www.linkedin.com/in/camille-laurent,C.Laurent@banque-horizon.fr,Banque Horizon,,12 Mar 2021',
  'Léa,Fontaine,https://www.linkedin.com/in/lea-fontaine,lea.fontaine@gmail.com,,,20 Jun 2016',
]
const linkedinCsv = (lines = LINES) => Buffer.from(['Notes:', '"Export LinkedIn"', '', HEADER, ...lines].join('\n'))

const upload = (buffer = linkedinCsv(), name = 'linkedin_connections.csv') =>
  request(app).post('/api/imports').attach('file', buffer, name)

const confirm = (id, body) => request(app).post(`/api/imports/${id}/confirm`).send(body)

async function uploadAndConfirm(buffer, extra = {}) {
  const res = await upload(buffer)
  const done = await confirm(res.body.id, { mapping: res.body.mapping, consent: true, ...extra })
  return { upload: res, confirm: done }
}

const count = async (table) => Number((await pool.query(`SELECT count(*) FROM ${table}`)).rows[0].count)

beforeEach(resetDb)
afterAll(() => pool.end())

describe('POST /api/imports', () => {
  test('analyse un export LinkedIn et renvoie format, colonnes et bilan', async () => {
    const res = await upload()
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({
      fileName: 'linkedin_connections.csv',
      format: 'linkedin',
      formatLabel: 'LinkedIn',
      rowCount: 4,
      summary: { rowsRead: 4, duplicates: 1, withoutEmail: 1, ignored: 0, unique: 3 },
    })
    expect(res.body.id).toMatch(/^[0-9a-f-]{36}$/)
    expect(res.body.mapping['Position']).toBe('jobTitle')
    expect(res.body.columns.find((c) => c.column === 'Position')).toEqual({
      column: 'Position',
      example: 'Directrice des SI',
      field: 'jobTitle',
      readByAi: 'fonction et niveau',
    })
    expect(await count('contacts')).toBe(0)
  })

  test('refuse une requête sans fichier', async () => {
    const res = await request(app).post('/api/imports')
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('FILE_MISSING')
  })

  test('refuse un fichier de plus de 10 Mo', async () => {
    const res = await upload(Buffer.alloc(11 * 1024 * 1024, 'a'))
    expect(res.status).toBe(413)
    expect(res.body.error.code).toBe('FILE_TOO_LARGE')
  })

  test('refuse un fichier sans colonne exploitable', async () => {
    const res = await upload(Buffer.from('Téléphone,Ville\n0102030405,Paris\n'), 'divers.csv')
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('NO_USABLE_COLUMN')
    expect(await count('imports')).toBe(0)
  })

  test('garde les accents du nom de fichier', async () => {
    const res = await upload(linkedinCsv(), 'relations_été.csv')
    expect(res.body.fileName).toBe('relations_été.csv')
  })
})

describe('POST /api/imports/:id/preview', () => {
  test('recalcule le bilan quand l’association change', async () => {
    const { body } = await upload()
    const res = await request(app)
      .post(`/api/imports/${body.id}/preview`)
      .send({ mapping: { ...body.mapping, 'Email Address': 'ignore' } })
    expect(res.status).toBe(200)
    expect(res.body.summary).toEqual({ rowsRead: 4, duplicates: 1, withoutEmail: 3, ignored: 0, unique: 3 })
  })

  test('refuse une association invalide', async () => {
    const { body } = await upload()
    const res = await request(app).post(`/api/imports/${body.id}/preview`).send({ mapping: { Inconnue: 'email' } })
    expect(res.status).toBe(400)
    expect(res.body.error.code).toBe('INVALID_MAPPING')
  })
})

describe('POST /api/imports/:id/confirm', () => {
  test('refuse l’import sans attestation RGPD et n’enregistre rien', async () => {
    const { body } = await upload()
    for (const consent of [undefined, false]) {
      const res = await confirm(body.id, { mapping: body.mapping, consent })
      expect(res.status).toBe(400)
      expect(res.body.error.code).toBe('CONSENT_REQUIRED')
    }
    expect(await count('contacts')).toBe(0)
  })

  test('enregistre les contacts, leurs sources, leurs tags et l’attestation', async () => {
    const { upload: up, confirm: res } = await uploadAndConfirm(linkedinCsv(), { listTag: 'Réseau LinkedIn de Marc' })
    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      id: up.body.id,
      summary: { rowsRead: 4, duplicates: 1, withoutEmail: 1, ignored: 0, unique: 3, created: 3, updated: 0 },
    })
    expect(await count('contacts')).toBe(3)
    expect(await count('contact_sources')).toBe(3)

    const { rows: listTagged } = await pool.query(
      `SELECT count(*)::int AS n FROM contact_tags ct JOIN tags t ON t.id = ct.tag_id
       WHERE t.dimension = 'liste' AND t.value = 'Réseau LinkedIn de Marc' AND ct.source = 'utilisateur'`,
    )
    expect(listTagged[0].n).toBe(3)

    const { rows: lea } = await pool.query(
      `SELECT array_agg(t.value) AS tags FROM contacts c
       JOIN contact_tags ct ON ct.contact_id = c.id JOIN tags t ON t.id = ct.tag_id
       WHERE c.email = 'lea.fontaine@gmail.com'`,
    )
    expect(lea[0].tags.sort()).toEqual(['Email perso', 'Réseau LinkedIn de Marc', 'À qualifier'])

    const { rows: imp } = await pool.query('SELECT status, raw_file, consent_at, unique_count FROM imports')
    expect(imp[0]).toMatchObject({ status: 'done', raw_file: null, unique_count: 3 })
    expect(imp[0].consent_at).toBeInstanceOf(Date)
  })

  test('une seconde confirmation (double clic) est refusée et ne duplique rien', async () => {
    const { upload: up } = await uploadAndConfirm(linkedinCsv())
    const res = await confirm(up.body.id, { mapping: up.body.mapping, consent: true })
    expect(res.status).toBe(409)
    expect(res.body.error.code).toBe('IMPORT_ALREADY_CONFIRMED')
    expect(await count('contacts')).toBe(3)
  })

  test('confirmations simultanées : une seule réussit', async () => {
    const lines = Array.from({ length: 2000 }, (_, i) => `Prénom${i},Nom${i},https://www.linkedin.com/in/p${i},,Société ${i % 50},Poste,12 Mar 2021`)
    const { body } = await upload(linkedinCsv(lines))
    const results = await Promise.all(Array.from({ length: 5 }, () => confirm(body.id, { mapping: body.mapping, consent: true })))
    expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409, 409, 409])
    expect(await count('contact_sources')).toBe(2000)
  })

  test('ré-importer le même fichier ne crée aucun contact (EF-11)', async () => {
    await uploadAndConfirm(linkedinCsv())
    const { confirm: res } = await uploadAndConfirm(linkedinCsv())
    expect(res.body.summary).toMatchObject({ created: 0, updated: 3 })
    expect(await count('contacts')).toBe(3)
    expect(await count('contact_sources')).toBe(6)
  })

  test('une valeur vide au ré-import n’efface pas la valeur existante', async () => {
    await uploadAndConfirm(linkedinCsv())
    await uploadAndConfirm(
      linkedinCsv(['Thomas,Nguyen,https://www.linkedin.com/in/thomas-nguyen,,,,']),
    )
    const { rows } = await pool.query(`SELECT company, job_title FROM contacts WHERE last_name = 'Nguyen'`)
    expect(rows[0]).toEqual({ company: 'Finéo Assurances', job_title: 'Head of Data' })
  })

  test('le tag « À qualifier » disparaît quand un ré-import apporte le poste', async () => {
    await uploadAndConfirm(linkedinCsv())
    await uploadAndConfirm(
      linkedinCsv(['Léa,Fontaine,https://www.linkedin.com/in/lea-fontaine,lea.fontaine@gmail.com,Datasens,Consultante BI,20 Jun 2016']),
    )
    const { rows } = await pool.query(
      `SELECT t.value FROM contacts c JOIN contact_tags ct ON ct.contact_id = c.id JOIN tags t ON t.id = ct.tag_id
       WHERE c.last_name = 'Fontaine'`,
    )
    expect(rows.map((r) => r.value)).toEqual(['Email perso'])
  })

  test('renvoie 404 pour un import inconnu ou un identifiant invalide', async () => {
    const unknown = await confirm('00000000-0000-4000-8000-000000000000', { mapping: {}, consent: true })
    expect(unknown.status).toBe(404)
    expect(unknown.body.error.code).toBe('IMPORT_NOT_FOUND')
    const invalid = await confirm('pas-un-uuid', { mapping: {}, consent: true })
    expect(invalid.status).toBe(404)
  })
})

describe('ré-imports d’un format à l’autre', () => {
  const POST_DEC_2026 = (lines) =>
    Buffer.from(['Notes:', '"Export LinkedIn"', '', 'First Name,Last Name,URL,Connected On', ...lines].join('\n'))

  test('un export d’après le 20/12/2026 met à jour les contacts existants sans doublon ni « À qualifier »', async () => {
    await uploadAndConfirm(linkedinCsv())
    const { confirm: res } = await uploadAndConfirm(
      POST_DEC_2026([
        'Camille,Laurent,https://www.linkedin.com/in/camille-laurent,12 Mar 2021',
        'Thomas,Nguyen,https://www.linkedin.com/in/thomas-nguyen,03 Jan 2019',
      ]),
    )
    expect(res.body.summary).toMatchObject({ created: 0, updated: 2 })
    expect(await count('contacts')).toBe(3)

    const { rows } = await pool.query(
      `SELECT c.last_name, array_remove(array_agg(t.value), NULL) AS tags FROM contacts c
       LEFT JOIN contact_tags ct ON ct.contact_id = c.id LEFT JOIN tags t ON t.id = ct.tag_id
       WHERE c.last_name IN ('Laurent', 'Nguyen') GROUP BY c.last_name ORDER BY c.last_name`,
    )
    expect(rows.map((r) => r.last_name)).toEqual(['Laurent', 'Nguyen'])
    expect(rows[0].tags).toContain('Email pro')
    expect(rows[0].tags).not.toContain('À qualifier')
    expect(rows[1].tags).not.toContain('À qualifier')
  })

  test('ignorer la colonne Email au ré-import ne recrée pas les contacts', async () => {
    const first = await uploadAndConfirm(linkedinCsv())
    const res = await upload(linkedinCsv())
    const done = await confirm(res.body.id, { mapping: { ...first.upload.body.mapping, 'Email Address': 'ignore' }, consent: true })
    expect(done.body.summary).toMatchObject({ created: 0 })
    expect(await count('contacts')).toBe(3)
  })
})

describe('protection des données', () => {
  test('un import jamais confirmé depuis plus de 24 h est effacé au chargement suivant', async () => {
    const old = await upload()
    await pool.query(`UPDATE imports SET created_at = now() - interval '25 hours' WHERE id = $1`, [old.body.id])
    const recent = await upload()
    await upload()
    const { rows } = await pool.query('SELECT id FROM imports ORDER BY created_at')
    expect(rows.map((r) => r.id)).not.toContain(old.body.id)
    expect(rows.map((r) => r.id)).toContain(recent.body.id)
  })

  test('l’API n’autorise pas les appels venant d’autres sites (pas de CORS ouvert)', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://site-malveillant.example')
    expect(res.headers['access-control-allow-origin']).toBeUndefined()
  })
})
