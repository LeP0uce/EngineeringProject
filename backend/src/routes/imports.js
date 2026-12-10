import { Router } from 'express'
import multer from 'multer'
import { and, eq, lt, sql } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '../db/client.js'
import { upsertContacts } from '../db/contacts-repo.js'
import { imports } from '../db/schema.js'
import { HttpError } from '../http/errors.js'
import { analyzeFile } from '../import/analyze.js'

const MAX_FILE_SIZE = 10 * 1024 * 1024
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE, files: 1 },
  defParamCharset: 'utf8',
})

const mappingSchema = z.record(z.string(), z.string())
const previewSchema = z.object({ mapping: mappingSchema })
const confirmSchema = z.object({
  mapping: mappingSchema,
  listTag: z.string().trim().max(80).optional(),
  consent: z.literal(true),
})

const notFound = () => new HttpError(404, 'IMPORT_NOT_FOUND', 'Import introuvable.')

function parseBody(schema, body) {
  const result = schema.safeParse(body ?? {})
  if (result.success) return result.data
  if (result.error.issues.some((issue) => issue.path[0] === 'consent')) {
    throw new HttpError(400, 'CONSENT_REQUIRED', "Cochez l'attestation RGPD avant d'importer.")
  }
  throw new HttpError(400, 'INVALID_MAPPING', 'Association des colonnes invalide.')
}

async function findPendingImport(executor, id, { lock = false } = {}) {
  if (!UUID.test(id)) throw notFound()
  let query = executor.select().from(imports).where(eq(imports.id, id))
  if (lock) query = query.for('update')
  const [found] = await query
  if (!found) throw notFound()
  if (found.status !== 'pending') {
    throw new HttpError(409, 'IMPORT_ALREADY_CONFIRMED', 'Cet import a déjà été confirmé.')
  }
  return found
}

export const importsRouter = Router()

// Étape 1 : chargement du fichier, aperçu et bilan. Rien n'est encore enregistré dans les contacts.
importsRouter.post('/', upload.single('file'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'FILE_MISSING', 'Aucun fichier reçu.')
  // Minimisation (RGPD, art. 5) : un fichier jamais confirmé n'est pas gardé plus de 24 h.
  await db.delete(imports).where(and(eq(imports.status, 'pending'), lt(imports.createdAt, sql`now() - interval '24 hours'`)))
  const analysis = analyzeFile(req.file.buffer)
  const [created] = await db
    .insert(imports)
    .values({ fileName: req.file.originalname, format: analysis.format, rawFile: req.file.buffer })
    .returning({ id: imports.id })

  res.status(201).json({
    id: created.id,
    fileName: req.file.originalname,
    format: analysis.format,
    formatLabel: analysis.formatLabel,
    rowCount: analysis.rowCount,
    columns: analysis.columns,
    mapping: analysis.mapping,
    summary: analysis.summary,
  })
})

// Bilan recalculé pour une autre association des colonnes (EF-08).
importsRouter.post('/:id/preview', async (req, res) => {
  const { mapping } = parseBody(previewSchema, req.body)
  const found = await findPendingImport(db, req.params.id)
  res.json({ summary: analyzeFile(found.rawFile, mapping).summary })
})

// Étape 2 : attestation RGPD, enregistrement des contacts en une transaction, effacement du fichier brut.
importsRouter.post('/:id/confirm', async (req, res) => {
  const { mapping, listTag, consent } = parseBody(confirmSchema, req.body)

  const summary = await db.transaction(async (tx) => {
    const found = await findPendingImport(tx, req.params.id, { lock: true })
    const analysis = analyzeFile(found.rawFile, mapping)
    const { created, updated } = await upsertContacts(tx, analysis.contacts, { importId: found.id, listTag: listTag || null })
    const s = { ...analysis.summary, created, updated }

    await tx
      .update(imports)
      .set({
        status: 'done',
        rawFile: null,
        listTag: listTag || null,
        consentAt: consent ? new Date() : null,
        rowsRead: s.rowsRead,
        duplicates: s.duplicates,
        withoutEmail: s.withoutEmail,
        ignored: s.ignored,
        uniqueCount: s.unique,
        createdCount: created,
        updatedCount: updated,
        confirmedAt: new Date(),
      })
      .where(eq(imports.id, found.id))
    return s
  })

  res.json({ id: req.params.id, summary })
})
