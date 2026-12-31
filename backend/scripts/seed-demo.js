// Crée le compte de démo, une communauté de contacts fictifs et une opposition. Relançable sans doublon.
// Usage : npm run seed:demo
import 'dotenv/config'
import { eq } from 'drizzle-orm'
import { hashPassword } from '../src/auth/password.js'
import { db, pool } from '../src/db/client.js'
import { communities, communityContacts, contacts, contactTags, oppositions, tags, users } from '../src/db/schema.js'
import { dedupKey, emailType, normalizeLinkedinUrl } from '../src/import/normalize.js'

const EMAIL = 'demo@referow.test'
const password = process.env.DEMO_PASSWORD ?? ''
if (password.length < 12) {
  console.error('DEMO_PASSWORD manquant ou trop court dans backend/.env (12 caractères minimum).')
  process.exit(1)
}

// Personnes et sociétés inventées ; le domaine .test n'existe pas sur Internet.
const PEOPLE = [
  { firstName: 'Camille', lastName: 'Laurent', email: 'c.laurent@banque-horizon.test', company: 'Banque Horizon', jobTitle: 'Directrice des systèmes d’information', secteur: 'Banque & finance' },
  { firstName: 'Thomas', lastName: 'Nguyen', email: 't.nguyen@fineo.test', company: 'Finéo Assurances', jobTitle: 'Directeur technique', secteur: 'Assurance' },
  { firstName: 'Marion', lastName: 'Chevalier', email: null, linkedinUrl: 'https://www.linkedin.com/in/demo-fictif-marion-chevalier', company: 'Banque Horizon', jobTitle: 'DSI adjointe', secteur: 'Banque & finance' },
  // En opposition : ne doit jamais être transmise.
  { firstName: 'Sarah', lastName: 'Benali', email: 's.benali@verdane.test', company: 'Verdane Assurances', jobTitle: 'CTO', secteur: 'Assurance' },
  // Ni email ni profil : ignoré à l'envoi.
  { firstName: 'Nicolas', lastName: 'Roux', email: null, company: 'Banque Horizon', jobTitle: 'DSI', secteur: 'Banque & finance' },
]

await db.transaction(async (tx) => {
  const passwordHash = await hashPassword(password)
  await tx.insert(users).values({ email: EMAIL, passwordHash }).onConflictDoUpdate({ target: users.email, set: { passwordHash } })

  const [community] = await tx
    .insert(communities)
    .values({ slug: 'dsi-banque', name: 'DSI Banque & Assurance' })
    .onConflictDoUpdate({ target: communities.slug, set: { name: 'DSI Banque & Assurance' } })
    .returning()

  for (const { secteur, ...person } of PEOPLE) {
    const key = dedupKey(person)
    await tx
      .insert(contacts)
      .values({ ...person, dedupKey: key, linkedinKey: normalizeLinkedinUrl(person.linkedinUrl) })
      .onConflictDoNothing()
    const [contact] = await tx.select({ id: contacts.id }).from(contacts).where(eq(contacts.dedupKey, key))
    await tx.insert(communityContacts).values({ communityId: community.id, contactId: contact.id }).onConflictDoNothing()

    const wanted = { fonction: 'IT / DSI', niveau: 'Décideur', secteur, typeEmail: emailType(person.email) }
    for (const [dimension, value] of Object.entries(wanted).filter(([, v]) => v)) {
      const [tag] = await tx
        .insert(tags)
        .values({ dimension, value })
        .onConflictDoUpdate({ target: [tags.dimension, tags.value], set: { value } })
        .returning()
      await tx.insert(contactTags).values({ contactId: contact.id, tagId: tag.id, source: 'utilisateur' }).onConflictDoNothing()
    }
  }
  await tx.insert(oppositions).values({ email: 's.benali@verdane.test' }).onConflictDoNothing()

  console.log(`Compte : ${EMAIL} (mot de passe : DEMO_PASSWORD dans backend/.env)`)
  console.log(`Communauté « ${community.name} » : ${community.id}`)
})
await pool.end()
