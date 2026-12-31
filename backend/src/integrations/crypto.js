import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'

const ALGORITHM = 'aes-256-gcm'
const VERSION = 'v1'

// Clé de 32 octets en base64 ou en hexadécimal (64 caractères).
function encryptionKey() {
  const raw = process.env.INTEGRATION_ENC_KEY ?? ''
  const key = Buffer.from(raw, /^[0-9a-f]{64}$/i.test(raw) ? 'hex' : 'base64')
  if (key.length !== 32) {
    throw new Error('INTEGRATION_ENC_KEY absente ou invalide (32 octets attendus) : voir backend/.env.example')
  }
  return key
}

/** Vérifie la clé au démarrage plutôt qu'à la première intégration. */
export const assertEncryptionKey = () => void encryptionKey()

/** L'id de l'intégration est authentifié avec le texte : une config recopiée sur une autre ligne est refusée. */
export function encryptConfig(config, integrationId) {
  const iv = randomBytes(12)
  const cipher = createCipheriv(ALGORITHM, encryptionKey(), iv)
  cipher.setAAD(Buffer.from(integrationId))
  const data = Buffer.concat([cipher.update(JSON.stringify(config), 'utf8'), cipher.final()])
  return [VERSION, ...[iv, cipher.getAuthTag(), data].map((b) => b.toString('base64url'))].join('.')
}

export function decryptConfig(encrypted, integrationId) {
  const [version, ...parts] = encrypted.split('.')
  if (version !== VERSION || parts.length !== 3) throw new Error('Configuration chiffrée illisible.')
  const [iv, tag, data] = parts.map((p) => Buffer.from(p, 'base64url'))
  const decipher = createDecipheriv(ALGORITHM, encryptionKey(), iv, { authTagLength: 16 })
  decipher.setAAD(Buffer.from(integrationId))
  decipher.setAuthTag(tag)
  return JSON.parse(Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8'))
}

export const maskSecret = (secret) => `${'•'.repeat(8)}${secret.slice(-4)}`
