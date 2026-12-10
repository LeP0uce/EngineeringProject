import { pool } from '../src/db/client.js'

// Vide toutes les tables de la base de test.
export async function resetDb() {
  await pool.query('TRUNCATE contact_tags, contact_sources, tags, contacts, imports RESTART IDENTITY CASCADE')
}

export { pool }
