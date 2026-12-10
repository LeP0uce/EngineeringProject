import { and, eq, inArray, or, sql } from 'drizzle-orm'
import { ruleTagsFor } from '../import/dedupe.js'
import { normalizeLinkedinUrl } from '../import/normalize.js'
import { contacts, contactSources, contactTags, tags } from './schema.js'

const CHUNK_SIZE = 1000
const FIELDS = ['firstName', 'lastName', 'email', 'emailDomain', 'company', 'jobTitle', 'connectedOn', 'linkedinUrl', 'linkedinKey']

// Tous les tags de règle possibles : créés d'avance, car ils dépendent de la fiche fusionnée en base.
const RULE_TAGS = [
  { dimension: 'typeEmail', value: 'Email pro' },
  { dimension: 'typeEmail', value: 'Email perso' },
  { dimension: 'statut', value: 'À qualifier' },
]

const chunks = (list, size) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, (i + 1) * size))
const tagKey = (t) => `${t.dimension}|${t.value}`

async function tagIds(tx, wanted) {
  await tx.insert(tags).values(wanted).onConflictDoNothing()
  const rows = await tx
    .select()
    .from(tags)
    .where(sql`(${tags.dimension}, ${tags.value}) IN (${sql.join(wanted.map((t) => sql`(${t.dimension}, ${t.value})`), sql`, `)})`)
  return new Map(rows.map((t) => [tagKey(t), t.id]))
}

// Contacts déjà en base qui correspondent au paquet : par email, par profil LinkedIn ou par clé de dédoublonnage.
async function findExisting(tx, rows) {
  const emails = rows.map((r) => r.email).filter(Boolean)
  const keys = rows.map((r) => r.linkedinKey).filter(Boolean)
  const found = await tx
    .select({ id: contacts.id, email: contacts.email, linkedinKey: contacts.linkedinKey, dedupKey: contacts.dedupKey })
    .from(contacts)
    .where(or(inArray(contacts.email, emails), inArray(contacts.linkedinKey, keys), inArray(contacts.dedupKey, rows.map((r) => r.dedupKey))))
  const byEmail = new Map(found.filter((f) => f.email).map((f) => [f.email, f.id]))
  const byKey = new Map(found.filter((f) => f.linkedinKey).map((f) => [f.linkedinKey, f.id]))
  const byDedup = new Map(found.map((f) => [f.dedupKey, f.id]))
  return (r) => (r.email && byEmail.get(r.email)) || (r.linkedinKey && byKey.get(r.linkedinKey)) || byDedup.get(r.dedupKey)
}

// Une nouvelle valeur non vide remplace l'ancienne ; une valeur vide ne l'efface jamais (EF-04, EF-11).
async function updateExisting(tx, updates) {
  const values = sql.join(
    updates.map(
      (u) => sql`(${u.id}::uuid, ${u.firstName}, ${u.lastName}, ${u.email}, ${u.emailDomain}, ${u.company},
        ${u.jobTitle}, ${u.connectedOn}::date, ${u.linkedinUrl}, ${u.linkedinKey})`,
    ),
    sql`, `,
  )
  const { rows } = await tx.execute(sql`
    UPDATE contacts AS c SET
      first_name = coalesce(v.first_name, c.first_name),
      last_name = coalesce(v.last_name, c.last_name),
      email = coalesce(v.email, c.email),
      email_domain = coalesce(v.email_domain, c.email_domain),
      company = coalesce(v.company, c.company),
      job_title = coalesce(v.job_title, c.job_title),
      connected_on = coalesce(v.connected_on, c.connected_on),
      linkedin_url = coalesce(v.linkedin_url, c.linkedin_url),
      linkedin_key = coalesce(v.linkedin_key, c.linkedin_key),
      updated_at = now()
    FROM (VALUES ${values}) AS v(id, first_name, last_name, email, email_domain, company, job_title, connected_on, linkedin_url, linkedin_key)
    WHERE c.id = v.id
    RETURNING c.id, c.email, c.job_title AS "jobTitle", c.company`)
  return rows
}

/**
 * Enregistre les contacts d'un import par paquets : mise à jour des contacts déjà connus, insertion des autres,
 * provenance (contact_sources), tags de règle recalculés sur la fiche fusionnée, et tag de liste.
 * @returns {Promise<{ created: number, updated: number }>}
 */
export async function upsertContacts(tx, list, { importId, listTag }) {
  const listTagDef = listTag ? { dimension: 'liste', value: listTag } : null
  const ids = await tagIds(tx, listTagDef ? [...RULE_TAGS, listTagDef] : RULE_TAGS)

  let created = 0
  for (const chunk of chunks(list, CHUNK_SIZE)) {
    const rows = chunk.map(({ ruleTags, ...c }) => ({ ...c, linkedinKey: normalizeLinkedinUrl(c.linkedinUrl) }))
    const match = await findExisting(tx, rows)

    // Plusieurs lignes peuvent désigner le même contact en base (l'une par email, l'autre par profil) : fusion.
    const updatesById = new Map()
    const inserts = []
    for (const r of rows) {
      const id = match(r)
      if (!id) {
        inserts.push(r)
      } else if (updatesById.has(id)) {
        const target = updatesById.get(id)
        for (const f of FIELDS) target[f] ??= r[f]
      } else {
        updatesById.set(id, { ...r, id })
      }
    }

    const saved = []
    if (inserts.length) {
      saved.push(
        ...(await tx
          .insert(contacts)
          .values(inserts)
          .returning({ id: contacts.id, email: contacts.email, jobTitle: contacts.jobTitle, company: contacts.company })),
      )
    }
    if (updatesById.size) saved.push(...(await updateExisting(tx, [...updatesById.values()])))
    created += inserts.length

    const contactIds = saved.map((s) => s.id)
    await tx
      .insert(contactSources)
      .values(contactIds.map((contactId) => ({ contactId, importId })))
      .onConflictDoNothing()

    await tx.delete(contactTags).where(and(inArray(contactTags.contactId, contactIds), eq(contactTags.source, 'regle')))
    const links = saved.flatMap((s) => {
      const rule = ruleTagsFor(s).map((t) => ({ contactId: s.id, tagId: ids.get(tagKey(t)), source: 'regle' }))
      return listTagDef ? [...rule, { contactId: s.id, tagId: ids.get(tagKey(listTagDef)), source: 'utilisateur' }] : rule
    })
    if (links.length) await tx.insert(contactTags).values(links).onConflictDoNothing()
  }

  return { created, updated: list.length - created }
}
