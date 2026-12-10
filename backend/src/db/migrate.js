import 'dotenv/config'
import { fileURLToPath, pathToFileURL } from 'node:url'
import pg from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'

// fileURLToPath décode le chemin : un dossier « C:/Users/Jean Dupont/… » (espace, accents) fonctionne.
const MIGRATIONS_FOLDER = fileURLToPath(new URL('../../drizzle', import.meta.url))

// Applique les migrations versionnées du dossier drizzle/ sur la base donnée.
export async function runMigrations(connectionString) {
  const pool = new pg.Pool({ connectionString })
  try {
    await migrate(drizzle(pool), { migrationsFolder: MIGRATIONS_FOLDER })
  } finally {
    await pool.end()
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const url = process.argv[2] === '--test' ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL
  await runMigrations(url)
  console.log('Migrations appliquées.')
}
