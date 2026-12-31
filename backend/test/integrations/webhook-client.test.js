import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { postWebhook } from '../../src/integrations/webhook-client.js'
import { startWebhookServer } from '../webhook-server.js'

const SECRET = 'un-secret-de-test-1234'
let hook
let sleep

beforeAll(async () => {
  hook = await startWebhookServer()
})
beforeEach(() => {
  hook.reset()
  sleep = vi.fn().mockResolvedValue()
})
afterAll(() => hook.close())

const post = (options) =>
  postWebhook({ url: hook.url, secret: SECRET, deliveryId: 'envoi-1', payload: { event: 'integration.test' } }, { sleep, ...options })

test('envoie le JSON avec les en-têtes attendus', async () => {
  expect(await post()).toMatchObject({ ok: true, httpStatus: 200, attempts: 1, error: null, responseExcerpt: 'ok' })
  expect(hook.requests).toHaveLength(1)
  expect(hook.requests[0]).toMatchObject({
    method: 'POST',
    path: '/webhook/referow',
    body: { event: 'integration.test' },
    headers: { 'content-type': 'application/json', 'x-referow-secret': SECRET, 'x-referow-delivery': 'envoi-1' },
  })
})

test.each([500, 503, 429])('fait 3 tentatives sur une erreur %i, après 1 s puis 2 s', async (status) => {
  hook.respond = () => ({ status })
  expect(await post()).toMatchObject({ ok: false, httpStatus: status, attempts: 3 })
  expect(hook.requests).toHaveLength(3)
  expect(sleep.mock.calls).toEqual([[1000], [2000]])
})

test("s'arrête dès qu'une tentative réussit", async () => {
  hook.respond = (n) => ({ status: n === 0 ? 502 : 200 })
  expect(await post()).toMatchObject({ ok: true, attempts: 2, error: null })
})

test.each([400, 401, 404])('ne réessaie pas sur une erreur %i', async (status) => {
  hook.respond = () => ({ status })
  expect(await post()).toMatchObject({ ok: false, httpStatus: status, attempts: 1 })
  expect(hook.requests).toHaveLength(1)
  expect(sleep).not.toHaveBeenCalled()
})

test('ne suit pas les redirections', async () => {
  hook.respond = () => ({ status: 302, headers: { Location: '/ailleurs' } })
  expect(await post()).toMatchObject({ ok: false, httpStatus: 302, attempts: 1 })
  expect(hook.requests).toHaveLength(1)
})

test('abandonne un outil qui ne répond pas, puis réessaie', async () => {
  hook.respond = () => null
  expect(await post({ timeoutMs: 100 })).toMatchObject({ ok: false, httpStatus: null, attempts: 3, error: 'Pas de réponse en 0.1 s.' })
})

test('réessaie sur une erreur réseau', async () => {
  const closed = await startWebhookServer()
  await closed.close()
  const result = await postWebhook({ url: closed.url, secret: SECRET, deliveryId: 'x', payload: {} }, { sleep })
  expect(result).toMatchObject({ ok: false, httpStatus: null, attempts: 3 })
  expect(result.error).toMatch(/^Erreur réseau/)
})

test("n'appelle pas une adresse interne enregistrée malgré tout", async () => {
  const result = await postWebhook({ url: 'https://127.0.0.1/hook', secret: SECRET, deliveryId: 'x', payload: {} }, { sleep })
  expect(result).toMatchObject({ ok: false, attempts: 1, error: expect.stringContaining('adresse interne') })
})

test("retire le secret de l'extrait de réponse et le limite à 500 caractères", async () => {
  hook.respond = (n, req) => ({ status: 200, body: `reçu ${req.headers['x-referow-secret']} ${'a'.repeat(9000)}` })
  const { responseExcerpt } = await post()
  expect(responseExcerpt).not.toContain(SECRET)
  expect(responseExcerpt).toHaveLength(500)
})
