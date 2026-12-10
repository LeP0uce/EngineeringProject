import 'dotenv/config'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Les tests d'API partagent la base referow_test : pas d'exécution en parallèle.
    fileParallelism: false,
    globalSetup: './test/global-setup.js',
    env: { DATABASE_URL: process.env.TEST_DATABASE_URL },
  },
})
