import { Router } from 'express'
import { desc } from 'drizzle-orm'
import { db } from '../db/client.js'
import { sends } from '../db/schema.js'
import { presentSend } from '../integrations/send-community.js'

const DEFAULT_LIMIT = 20
const MAX_LIMIT = 100

export const sendsRouter = Router()

sendsRouter.get('/', async (req, res) => {
  const asked = Number.parseInt(req.query.limit, 10)
  const limit = asked >= 1 ? Math.min(asked, MAX_LIMIT) : DEFAULT_LIMIT
  const rows = await db.select().from(sends).orderBy(desc(sends.createdAt)).limit(limit)
  res.json({ items: rows.map(presentSend) })
})
