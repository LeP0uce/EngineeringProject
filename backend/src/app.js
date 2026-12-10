import express from 'express'
import cors from 'cors'
import { errorHandler, notFound } from './http/errors.js'
import { contactsRouter } from './routes/contacts.js'
import { importsRouter } from './routes/imports.js'

export function createApp() {
  const app = express()

  app.use(cors())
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
