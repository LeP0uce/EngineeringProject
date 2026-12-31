import { pool } from '../src/db/client.js'

// Garde-fou : les tests vident les tables, ils ne doivent jamais tourner sur la base de démo.
if (!/_test(\?|$)/.test(process.env.DATABASE_URL ?? '')) {
  throw new Error('Les tests doivent utiliser une base dont le nom finit par _test (TEST_DATABASE_URL).')
}

// Vide toutes les tables de la base de test.
export async function resetDb() {
  await pool.query(`TRUNCATE sends, integrations, oppositions, community_contacts, communities, session, users,
    contact_tags, contact_sources, tags, contacts, imports RESTART IDENTITY CASCADE`)
}

export { pool }
