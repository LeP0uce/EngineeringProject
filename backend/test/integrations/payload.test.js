import { expect, test } from 'vitest'
import { buildCommunityMessages } from '../../src/integrations/payload.js'

const community = { slug: 'dsi-banque', name: 'DSI Banque & Assurance' }
const people = (n) => Array.from({ length: n }, (_, i) => ({ id: String(i), firstName: `P${i}`, tags: {} }))

test('respecte le format du message, avec des champs vides plutôt que null', () => {
  const sentAt = new Date('2026-12-31T10:00:00Z')
  const contact = { id: 'x', firstName: 'Camille', email: null, tags: { fonction: ['IT / DSI'], secteur: ['Assurance', 'Banque'] } }
  expect(buildCommunityMessages(community, [contact], sentAt)).toEqual([
    {
      event: 'community.sent',
      community: { ...community, size: 1 },
      sentAt: '2026-12-31T10:00:00.000Z',
      contacts: [
        {
          firstName: 'Camille', lastName: '', email: '', linkedinUrl: '', company: '', jobTitle: '',
          tags: { fonction: 'IT / DSI', niveau: '', secteur: 'Assurance, Banque', typeEmail: '' },
        },
      ],
    },
  ])
})

test('ne découpe pas à 500 contacts', () => {
  const messages = buildCommunityMessages(community, people(500))
  expect(messages).toHaveLength(1)
  expect(messages[0]).not.toHaveProperty('batch')
})

test('découpe en lots de 500 au-delà, sans perte ni doublon', () => {
  const messages = buildCommunityMessages(community, people(1201))
  expect(messages.map((m) => m.contacts.length)).toEqual([500, 500, 201])
  expect(messages.map((m) => m.batch)).toEqual([{ index: 1, total: 3 }, { index: 2, total: 3 }, { index: 3, total: 3 }])
  expect(messages.every((m) => m.community.size === 1201)).toBe(true)
  expect(new Set(messages.flatMap((m) => m.contacts.map((c) => c.firstName))).size).toBe(1201)
})
