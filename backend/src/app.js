import express from 'express'
import { requireAuth, sessionMiddleware } from './auth/session.js'
import { errorHandler, notFound } from './http/errors.js'
import { authRouter } from './routes/auth.js'
import { communitiesRouter } from './routes/communities.js'
import { contactsRouter } from './routes/contacts.js'
import { importsRouter } from './routes/imports.js'
import { integrationsRouter } from './routes/integrations.js'
import { sendsRouter } from './routes/sends.js'

export function createApp() {
  const app = express()

  // Pas de CORS : le front passe par le proxy Vite (même origine) ; un autre site ne peut pas lire l'API.

  app.use(express.json({ limit: '1mb' }))

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' })
  })
  app.use('/api/imports', importsRouter)
  app.use('/api/contacts', contactsRouter)

  // Import et contacts restent ouverts tant que le front n'a pas d'écran de connexion.
  app.use(sessionMiddleware())
  app.use('/api/auth', authRouter)
  app.use('/api/integrations', requireAuth, integrationsRouter)
  app.use('/api/communities', requireAuth, communitiesRouter)
  app.use('/api/sends', requireAuth, sendsRouter)

  app.use('/api', notFound)
  app.use(errorHandler)
  return app
}
