// Appels à l'API Express (proxy Vite : /api → http://localhost:3000).

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

async function request(path, init) {
  let res
  try {
    res = await fetch(`/api${path}`, init)
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', "Le serveur Referow ne répond pas. Vérifiez qu'il est lancé.")
  }
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    throw new ApiError(res.status, body?.error?.code ?? 'HTTP_ERROR', body?.error?.message ?? `Erreur ${res.status}.`)
  }
  return body
}

const postJson = (path, data) =>
  request(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })

// Champs Referow : clé de l'API → libellé affiché.
export const FIELD_LABELS = {
  firstName: 'Prénom',
  lastName: 'Nom',
  email: 'Email',
  company: 'Société',
  jobTitle: 'Poste',
  connectedOn: 'Date de connexion',
  linkedinUrl: 'URL LinkedIn',
  ignore: 'Ignorer',
}

// Ce que l'IA lira dans chaque champ (colonne « Lu par l'IA » de l'écran Import).
export const READ_BY_AI = {
  email: 'email pro ou perso',
  company: 'secteur',
  jobTitle: 'fonction et niveau',
  connectedOn: 'ancienneté',
}

export function uploadImport(file) {
  const form = new FormData()
  form.append('file', file)
  return request('/imports', { method: 'POST', body: form })
}

export const previewImport = (id, mapping) => postJson(`/imports/${id}/preview`, { mapping })

export const confirmImport = (id, { mapping, listTag, consent }) =>
  postJson(`/imports/${id}/confirm`, { mapping, listTag: listTag || undefined, consent })

export function listContacts({ search = '', page = 1, pageSize = 50 } = {}) {
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) })
  if (search) params.set('search', search)
  return request(`/contacts?${params}`)
}
