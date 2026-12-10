import express from 'express'
import { errorHandler, notFound } from './http/errors.js'
import { contactsRouter } from './routes/contacts.js'
import { importsRouter } from './routes/imports.js'

export function createApp() {
  const app = express()

  // Pas de CORS : le front passe par le proxy Vite (même origine) ; un autre site ne peut pas lire l'API.

  app.use(express.json({ limit: '1mb' }))

  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok' })
  })
  app.use('/api/imports', importsRouter)
  app.use('/api/contacts', contactsRouter)

  app.use('/api', notFound)
  app.use(errorHandler)
  return app
}
