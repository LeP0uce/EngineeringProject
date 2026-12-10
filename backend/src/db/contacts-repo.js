import { and, eq, inArray, sql } from 'drizzle-orm'
import { contacts, contactSources, contactTags, tags } from './schema.js'

const CHUNK_SIZE = 1000

const chunks = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size))

// Une nouvelle valeur non vide remplace l'ancienne ; une valeur vide ne l'efface jamais (EF-04, EF-11).
const keepExisting = (column) => sql.raw(`coalesce(excluded.${column}, contacts.${column})`)

const UPSERT_SET = {
  firstName: keepExisting('first_name'),
  lastName: keepExisting('last_name'),
  email: keepExisting('email'),
  emailDomain: keepExisting('email_domain'),
  company: keepExisting('company'),
  jobTitle: keepExisting('job_title'),
  connectedOn: keepExisting('connected_on'),
  linkedinUrl: keepExisting('linkedin_url'),
  updatedAt: sql`now()`,
}

async function tagIds(tx, wanted) {
  if (wanted.length === 0) return new Map()
  await tx.insert(tags).values(wanted).onConflictDoNothing()
  const rows = await tx
    .select()
    .from(tags)
    .where(sql`(${tags.dimension}, ${tags.value}) IN (${sql.join(wanted.map((t) => sql`(${t.dimension}, ${t.value})`), sql`, `)})`)
  return new Map(rows.map((t) => [`${t.dimension}|${t.value}`, t.id]))
}

/**
 * Enregistre les contacts d'un import par paquets : insertion ou mise à jour sur la clé de dédoublonnage,
 * provenance (contact_sources), tags de règle (recalculés) et tag de liste.
 * @returns {Promise<{ created: number, updated: number }>}
 */
export async function upsertContacts(tx, list, { importId, listTag }) {
  const wanted = new Map()
  for (const c of list) for (const t of c.ruleTags) wanted.set(`${t.dimension}|${t.value}`, t)
  if (listTag) wanted.set(`liste|${listTag}`, { dimension: 'liste', value: listTag })
  const ids = await tagIds(tx, [...wanted.values()])

  let created = 0
  for (const chunk of chunks(list, CHUNK_SIZE)) {
    const saved = await tx
      .insert(contacts)
      .values(chunk.map(({ ruleTags, ...c }) => c))
      .onConflictDoUpdate({ target: contacts.dedupKey, set: UPSERT_SET })
      .returning({ id: contacts.id, dedupKey: contacts.dedupKey, inserted: sql`(xmax = 0)` })

    created += saved.filter((s) => s.inserted).length
    const idByKey = new Map(saved.map((s) => [s.dedupKey, s.id]))
    const contactIds = saved.map((s) => s.id)

    await tx
      .insert(contactSources)
      .values(contactIds.map((contactId) => ({ contactId, importId })))
      .onConflictDoNothing()

    // Les tags de règle sont recalculés : un contact qui a reçu un poste n'est plus « À qualifier ».
    await tx.delete(contactTags).where(and(inArray(contactTags.contactId, contactIds), eq(contactTags.source, 'regle')))

    const links = chunk.flatMap((c) => {
      const contactId = idByKey.get(c.dedupKey)
      const rule = c.ruleTags.map((t) => ({ contactId, tagId: ids.get(`${t.dimension}|${t.value}`), source: 'regle' }))
      return listTag ? [...rule, { contactId, tagId: ids.get(`liste|${listTag}`), source: 'utilisateur' }] : rule
    })
    if (links.length) await tx.insert(contactTags).values(links).onConflictDoNothing()
  }

  return { created, updated: list.length - created }
}
