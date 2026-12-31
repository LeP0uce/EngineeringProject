import connectPgSimple from 'connect-pg-simple'
import session from 'express-session'
import { pool } from '../db/client.js'
import { HttpError } from '../http/errors.js'

export const SESSION_COOKIE = 'referow.sid'
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000

// Session gardée en base ; le navigateur ne reçoit qu'un identifiant signé.
export function sessionMiddleware() {
  if (!process.env.SESSION_SECRET) {
    throw new Error('SESSION_SECRET manquant : voir backend/.env.example')
  }
  const PgStore = connectPgSimple(session)
  return session({
    name: SESSION_COOKIE,
    secret: process.env.SESSION_SECRET,
    store: new PgStore({ pool, tableName: 'session' }),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: SESSION_DURATION_MS,
    },
  })
}

export function requireAuth(req, res, next) {
  if (!req.session?.userId) throw new HttpError(401, 'UNAUTHENTICATED', 'Connectez-vous pour continuer.')
  next()
}
