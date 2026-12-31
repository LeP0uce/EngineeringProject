import { and, asc, eq, inArray } from 'drizzle-orm'
import { db } from '../db/client.js'
import { communities, communityContacts, contacts, contactTags, integrations, oppositions, sends, tags } from '../db/schema.js'
import { HttpError } from '../http/errors.js'
import { normalizeEmail, normalizeLinkedinUrl } from '../import/normalize.js'
import { decryptConfig } from './crypto.js'
import { buildCommunityMessages, TAG_DIMENSIONS } from './payload.js'
import { postWebhook } from './webhook-client.js'

async function loadMembers(tx, communityId) {
  const members = await tx
    .select({
      id: contacts.id,
      firstName: contacts.firstName,
      lastName: contacts.lastName,
      email: contacts.email,
      linkedinUrl: contacts.linkedinUrl,
      company: contacts.company,
      jobTitle: contacts.jobTitle,
    })
    .from(contacts)
    .innerJoin(communityContacts, eq(communityContacts.contactId, contacts.id))
    .where(eq(communityContacts.communityId, communityId))
    .orderBy(asc(contacts.id))
  const tagRows = await tx
    .select({ contactId: contactTags.contactId, dimension: tags.dimension, value: tags.value })
    .from(contactTags)
    .innerJoin(tags, eq(tags.id, contactTags.tagId))
    .innerJoin(communityContacts, eq(communityContacts.contactId, contactTags.contactId))
    .where(
      and(
        eq(communityContacts.communityId, communityId),
        eq(contactTags.status, 'valide'),
        inArray(tags.dimension, TAG_DIMENSIONS),
      ),
    )
    .orderBy(asc(tags.value))

  const byId = new Map(members.map((m) => [m.id, { ...m, tags: {} }]))
  for (const { contactId, dimension, value } of tagRows) {
    const memberTags = byId.get(contactId).tags
    memberTags[dimension] ??= []
    memberTags[dimension].push(value)
  }
  return [...byId.values()]
}

// Retire les contacts injoignables (ni email ni profil LinkedIn) et ceux qui se sont opposés à la transmission.
async function keepSendable(tx, members) {
  const rows = await tx.select({ email: oppositions.email, linkedinKey: oppositions.linkedinKey }).from(oppositions)
  const emails = new Set(rows.map((r) => normalizeEmail(r.email)).filter(Boolean))
  const profiles = new Set(rows.map((r) => normalizeLinkedinUrl(r.linkedinKey)).filter(Boolean))
  return members.filter((m) => {
    const email = normalizeEmail(m.email)
    const profile = normalizeLinkedinUrl(m.linkedinUrl)
    return (email || profile) && !emails.has(email) && !profiles.has(profile)
  })
}

export async function sendCommunity(communityId, integrationId) {
  const [community] = await db.select().from(communities).where(eq(communities.id, communityId))
  if (!community) throw new HttpError(404, 'COMMUNITY_NOT_FOUND', 'Communauté introuvable.')
  const [integration] = await db.select().from(integrations).where(eq(integrations.id, integrationId))
  if (!integration) throw new HttpError(404, 'INTEGRATION_NOT_FOUND', 'Intégration introuvable.')
  if (integration.type !== 'webhook') {
    throw new HttpError(422, 'INTEGRATION_UNSUPPORTED', "L'envoi vers cet outil n'est pas encore disponible.")
  }
  const { url, secret } = decryptConfig(integration.config, integration.id)

  // La liste exacte est figée avant le premier appel. La ligne naît en échec : si le serveur s'arrête
  // en plein envoi, l'historique n'affiche jamais un faux succès.
  const { send, recipients } = await db.transaction(async (tx) => {
    const members = await loadMembers(tx, community.id)
    const recipients = await keepSendable(tx, members)
    if (!recipients.length) {
      throw new HttpError(422, 'NOTHING_TO_SEND', 'Aucun contact de cette communauté ne peut être transmis.')
    }
    const [send] = await tx
      .insert(sends)
      .values({
        communityId: community.id,
        communityName: community.name,
        integrationId: integration.id,
        integrationName: integration.name,
        destinationHost: new URL(url).host,
        contactIds: recipients.map((r) => r.id),
        ignoredCount: members.length - recipients.length,
        errorCount: recipients.length,
        status: 'échec',
        error: 'Envoi interrompu avant la fin.',
      })
      .returning()
    return { send, recipients }
  })

  let sentCount = 0
  let attempts = 0
  let last
  for (const payload of buildCommunityMessages(community, recipients)) {
    last = await postWebhook({ url, secret, deliveryId: send.id, payload })
    attempts += last.attempts
    if (last.ok) sentCount += payload.contacts.length
    // Bilan enregistré après chaque lot : il reste juste même si le serveur s'arrête avant le suivant.
    await db
      .update(sends)
      .set({
        sentCount,
        errorCount: recipients.length - sentCount,
        attempts,
        httpStatus: last.httpStatus,
        responseExcerpt: last.responseExcerpt,
        ...(!last.ok && { error: last.error }),
        ...(sentCount === recipients.length && { status: 'réussi', error: null }),
      })
      .where(eq(sends.id, send.id))
    if (!last.ok) break
  }

  const [final] = await db.select().from(sends).where(eq(sends.id, send.id))
  return final
}

export const presentSend = (s) => ({
  id: s.id,
  method: 'POST',
  destination: { name: s.integrationName, host: s.destinationHost },
  community: { id: s.communityId, name: s.communityName },
  contactCount: s.contactIds.length,
  summary: { sent: s.sentCount, ignored: s.ignoredCount, errors: s.errorCount },
  status: s.status,
  httpStatus: s.httpStatus,
  responseExcerpt: s.responseExcerpt,
  error: s.error,
  attempts: s.attempts,
  createdAt: s.createdAt,
})
