import { HttpError } from './errors.js'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const isUuid = (value) => UUID.test(value)

/** Valide un corps de requête avec Zod ; le premier problème devient une erreur 400. */
export function parseBody(schema, body) {
  const result = schema.safeParse(body ?? {})
  if (result.success) return result.data
  const [issue] = result.error.issues
  throw new HttpError(400, 'INVALID_BODY', `${issue.path.join('.') || 'corps'} : ${issue.message}`)
}
