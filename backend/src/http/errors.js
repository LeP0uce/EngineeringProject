import multer from 'multer'

export class HttpError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

const send = (res, status, code, message) => res.status(status).json({ error: { code, message } })

// Toutes les erreurs de l'API sortent au format { error: { code, message } }.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
    return send(res, 413, 'FILE_TOO_LARGE', 'Le fichier dépasse 10 Mo.')
  }
  if (err instanceof multer.MulterError) {
    return send(res, 400, 'INVALID_UPLOAD', 'Envoi du fichier invalide.')
  }
  if (err.type === 'entity.parse.failed') {
    return send(res, 400, 'INVALID_JSON', 'Corps de requête JSON invalide.')
  }
  if (err.code && err.status && err.status < 500) {
    return send(res, err.status, err.code, err.message)
  }
  console.error(err)
  return send(res, 500, 'INTERNAL_ERROR', 'Erreur interne du serveur.')
}

export function notFound(req, res) {
  send(res, 404, 'NOT_FOUND', 'Route inconnue.')
}
