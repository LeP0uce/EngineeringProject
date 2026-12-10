// Erreur métier de l'import : le code est stable (tests, front), le message est affiché tel quel.
export class ImportError extends Error {
  constructor(code, message, status = 400) {
    super(message)
    this.name = 'ImportError'
    this.code = code
    this.status = status
  }
}
