import { randomUUID } from 'node:crypto'
import { Router } from 'express'
import { desc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../db/client.js'
import { integrations } from '../db/schema.js'
import { HttpError } from '../http/errors.js'
import { isUuid, parseBody } from '../http/validate.js'
import { decryptConfig, encryptConfig, maskSecret } from '../integrations/crypto.js'
import { parseWebhookUrl, resolveSafeAddresses, UnsafeUrlError } from '../integrations/safe-url.js'
import { postWebhook } from '../integrations/webhook-client.js'

const createSchema = z.object({
  name: z.string().trim().min(1, 'nom obligatoire').max(80, '80 caractères maximum'),
  url: z.string().trim().min(1, 'URL obligatoire').max(2000, '2000 caractères maximum'),
  // 16 caractères minimum : on en affiche 4. Caractères ASCII visibles : le secret part dans un en-tête HTTP.
  secret: z
    .string()
    .min(16, '16 caractères minimum')
    .max(200, '200 caractères maximum')
    .regex(/^[\x21-\x7e]+$/, 'lettres sans accent, chiffres et symboles uniquement, sans espace'),
})

const notFound = () => new HttpError(404, 'INTEGRATION_NOT_FOUND', 'Intégration introuvable.')

// L'adresse complète du webhook suffit à déclencher un workflow : seul le domaine est renvoyé.
function present(integration) {
  const { url, secret } = decryptConfig(integration.config, integration.id)
  return {
    id: integration.id,
    type: integration.type,
    name: integration.name,
    host: new URL(url).host,
    secret: maskSecret(secret),
    createdAt: integration.createdAt,
  }
}

async function assertSafeUrl(raw) {
  try {
    await resolveSafeAddresses(parseWebhookUrl(raw))
  } catch (err) {
    if (err instanceof UnsafeUrlError) throw new HttpError(400, 'UNSAFE_URL', err.message)
    throw new HttpError(400, 'UNKNOWN_HOST', "Le nom de domaine de l'URL est introuvable.")
  }
}

export const integrationsRouter = Router()

integrationsRouter.post('/', async (req, res) => {
  const { name, url, secret } = parseBody(createSchema, req.body)
  await assertSafeUrl(url)
  const id = randomUUID()
  const [created] = await db
    .insert(integrations)
    .values({ id, type: 'webhook', name, config: encryptConfig({ url, secret }, id) })
    .returning()
  res.status(201).json(present(created))
})

integrationsRouter.get('/', async (req, res) => {
  // Seuls les webhooks ont une configuration { url, secret } pour l'instant.
  const rows = await db
    .select()
    .from(integrations)
    .where(eq(integrations.type, 'webhook'))
    .orderBy(desc(integrations.createdAt))
  res.json({ items: rows.map(present) })
})

integrationsRouter.delete('/:id', async (req, res) => {
  if (!isUuid(req.params.id)) throw notFound()
  const deleted = await db.delete(integrations).where(eq(integrations.id, req.params.id)).returning({ id: integrations.id })
  if (!deleted.length) throw notFound()
  res.status(204).end()
})

// Vérifie que l'outil reçoit bien les messages, sans transmettre de contact ni remplir l'historique.
integrationsRouter.post('/:id/test', async (req, res) => {
  if (!isUuid(req.params.id)) throw notFound()
  const [found] = await db.select().from(integrations).where(eq(integrations.id, req.params.id))
  if (!found || found.type !== 'webhook') throw notFound()
  const { url, secret } = decryptConfig(found.config, found.id)
  const result = await postWebhook({
    url,
    secret,
    deliveryId: randomUUID(),
    payload: { event: 'integration.test', integration: { name: found.name }, sentAt: new Date().toISOString() },
  })
  res.json(result)
})
