import 'dotenv/config'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Les tests d'API partagent la base referow_test : pas d'exécution en parallèle.
    fileParallelism: false,
    globalSetup: './test/global-setup.js',
    env: {
      DATABASE_URL: process.env.TEST_DATABASE_URL,
      // Valeurs de test, sans rapport avec celles de .env.
      SESSION_SECRET: 'secret-de-session-pour-les-tests',
      INTEGRATION_ENC_KEY: '00'.repeat(32),
      // Le webhook simulé écoute sur http://localhost.
      ALLOW_LOCAL_WEBHOOKS: 'true',
    },
  },
})
