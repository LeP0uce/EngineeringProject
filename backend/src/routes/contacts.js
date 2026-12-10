import { Router } from 'express'
import { asc, count, eq, inArray, sql } from 'drizzle-orm'
import { db } from '../db/client.js'
import { contacts, contactTags, tags } from '../db/schema.js'

const DEFAULT_PAGE_SIZE = 50
const MAX_PAGE_SIZE = 100

const toPositiveInt = (value, fallback) => {
  const n = Number.parseInt(value, 10)
  return Number.isFinite(n) && n >= 1 ? n : fallback
}

// Recherche sur prénom, nom, « prénom nom », société et email ; % et _ sont pris au pied de la lettre.
function searchCondition(search) {
  const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`
  return sql`(
    ${contacts.firstName} ILIKE ${pattern} OR ${contacts.lastName} ILIKE ${pattern}
    OR concat_ws(' ', ${contacts.firstName}, ${contacts.lastName}) ILIKE ${pattern}
    OR ${contacts.company} ILIKE ${pattern} OR ${contacts.email} ILIKE ${pattern}
  )`
}

export const contactsRouter = Router()

// Annuaire paginé côté serveur (EF-12, EF-13).
contactsRouter.get('/', async (req, res) => {
  const page = toPositiveInt(req.query.page, 1)
  const pageSize = Math.min(toPositiveInt(req.query.pageSize, DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE)
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
  const where = search ? searchCondition(search) : undefined

  const [{ total }] = await db.select({ total: count() }).from(contacts).where(where)
  const items = await db
    .select({
      id: contacts.id,
      firstName: contacts.firstName,
      lastName: contacts.lastName,
      email: contacts.email,
      company: contacts.company,
      jobTitle: contacts.jobTitle,
      connectedOn: contacts.connectedOn,
      linkedinUrl: contacts.linkedinUrl,
    })
    .from(contacts)
    .where(where)
    .orderBy(sql`${contacts.lastName} ASC NULLS LAST`, sql`${contacts.firstName} ASC NULLS LAST`, asc(contacts.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize)

  const tagsByContact = new Map(items.map((c) => [c.id, []]))
  if (items.length) {
    const rows = await db
      .select({ contactId: contactTags.contactId, dimension: tags.dimension, value: tags.value })
      .from(contactTags)
      .innerJoin(tags, eq(tags.id, contactTags.tagId))
      .where(inArray(contactTags.contactId, items.map((c) => c.id)))
    for (const { contactId, dimension, value } of rows) tagsByContact.get(contactId).push({ dimension, value })
  }

  res.json({
    items: items.map((c) => ({ ...c, tags: tagsByContact.get(c.id) })),
    total,
    page,
    pageSize,
  })
})
