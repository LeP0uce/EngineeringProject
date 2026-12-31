export const BATCH_SIZE = 500
export const TAG_DIMENSIONS = ['fonction', 'niveau', 'secteur', 'typeEmail']

// Un champ inconnu part vide plutôt que null : plus simple à utiliser dans n8n, Make ou Zapier.
const toMessageContact = (contact) => ({
  firstName: contact.firstName ?? '',
  lastName: contact.lastName ?? '',
  email: contact.email ?? '',
  linkedinUrl: contact.linkedinUrl ?? '',
  company: contact.company ?? '',
  jobTitle: contact.jobTitle ?? '',
  tags: Object.fromEntries(TAG_DIMENSIONS.map((d) => [d, (contact.tags?.[d] ?? []).join(', ')])),
})

/**
 * Messages à envoyer pour une communauté : un seul jusqu'à 500 contacts, sinon des lots numérotés à partir de 1.
 * `size` est le nombre total de contacts transmis, tous lots confondus.
 */
export function buildCommunityMessages(community, contacts, sentAt = new Date()) {
  const total = Math.ceil(contacts.length / BATCH_SIZE)
  return Array.from({ length: total }, (_, i) => ({
    event: 'community.sent',
    community: { slug: community.slug, name: community.name, size: contacts.length },
    sentAt: sentAt.toISOString(),
    ...(total > 1 && { batch: { index: i + 1, total } }),
    contacts: contacts.slice(i * BATCH_SIZE, (i + 1) * BATCH_SIZE).map(toMessageContact),
  }))
}
