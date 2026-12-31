import { Router } from 'express'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { hashPassword, verifyPassword } from '../auth/password.js'
import { requireAuth, SESSION_COOKIE } from '../auth/session.js'
import { db } from '../db/client.js'
import { users } from '../db/schema.js'
import { HttpError } from '../http/errors.js'
import { parseBody } from '../http/validate.js'

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(254),
  password: z.string().min(1).max(200),
})

// Vérifiée quand l'email est inconnu : le temps de réponse ne révèle pas quels comptes existent.
const DUMMY_HASH = await hashPassword('compte-inexistant')

export const authRouter = Router()

authRouter.post('/login', async (req, res) => {
  const { email, password } = parseBody(loginSchema, req.body)
  const [user] = await db.select().from(users).where(eq(users.email, email))
  const valid = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH)
  if (!user || !valid) throw new HttpError(401, 'INVALID_CREDENTIALS', 'Email ou mot de passe incorrect.')

  // Nouvel identifiant à la connexion, contre la fixation de session.
  await new Promise((resolve, reject) => req.session.regenerate((err) => (err ? reject(err) : resolve())))
  req.session.userId = user.id
  req.session.email = user.email
  res.json({ user: { id: user.id, email: user.email } })
})

authRouter.post('/logout', async (req, res) => {
  await new Promise((resolve, reject) => req.session.destroy((err) => (err ? reject(err) : resolve())))
  res.clearCookie(SESSION_COOKIE).status(204).end()
})

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: { id: req.session.userId, email: req.session.email } })
})
