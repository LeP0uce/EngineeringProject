import { ImportError } from './errors.js'

export const FIELDS = ['firstName', 'lastName', 'email', 'company', 'jobTitle', 'connectedOn', 'linkedinUrl', 'ignore']

export const FORMAT_LABELS = { linkedin: 'LinkedIn', outlook: 'Outlook', gmail: 'Gmail', csv: 'CSV libre' }

// Ce que l'IA lira dans chaque champ (affiché sur l'écran Import, colonne « Lu par l'IA »).
const READ_BY_AI = {
  email: 'email pro ou perso',
  company: 'secteur',
  jobTitle: 'fonction et niveau',
  connectedOn: 'ancienneté',
}

// En-têtes reconnus, écrits sous forme normalisée (voir normalizeHeader).
const SYNONYMS = {
  firstName: ['first name', 'firstname', 'prenom', 'given name'],
  lastName: ['last name', 'lastname', 'nom', 'nom de famille', 'family name', 'surname'],
  email: [
    'email', 'e mail', 'mail', 'courriel', 'email address', 'e mail address', 'adresse email', 'adresse e mail',
    'adresse mail', 'adresse de messagerie', 'e mail 1 value',
  ],
  company: ['company', 'societe', 'entreprise', 'employeur', 'organisation', 'organization', 'organization name', 'organization 1 name'],
  jobTitle: [
    'position', 'job title', 'poste', 'fonction', 'intitule de poste', 'intitule du poste', 'organization title',
    'organization 1 title', 'title', 'titre',
  ],
  connectedOn: ['connected on', 'date de connexion', 'connexion'],
  linkedinUrl: ['url', 'linkedin', 'linkedin url', 'url linkedin', 'profile url', 'profil linkedin', 'url du profil'],
}

// Dans Outlook, « Title » / « Titre » est la civilité (M., Mme), pas le poste.
const FORMAT_OVERRIDES = {
  outlook: { title: 'ignore', titre: 'ignore' },
}

const FIELD_BY_HEADER = new Map(Object.entries(SYNONYMS).flatMap(([field, names]) => names.map((n) => [n, field])))

export function normalizeHeader(header) {
  return header
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/** @returns {'linkedin'|'outlook'|'gmail'|'csv'} */
export function detectFormat(headers) {
  const names = new Set(headers.map(normalizeHeader))
  if (names.has('connected on') && names.has('url')) return 'linkedin'
  if (names.has('e mail 1 value')) return 'gmail'
  if (names.has('e mail address') || names.has('adresse de messagerie')) return 'outlook'
  return 'csv'
}

/** Association proposée : en-tête → champ Referow. Chaque champ n'est attribué qu'à une colonne. */
export function suggestMapping(headers, format) {
  const overrides = FORMAT_OVERRIDES[format] ?? {}
  const taken = new Set()
  const mapping = {}
  for (const header of headers) {
    const name = normalizeHeader(header)
    let field = overrides[name] ?? FIELD_BY_HEADER.get(name) ?? 'ignore'
    if (field !== 'ignore' && taken.has(field)) field = 'ignore'
    taken.add(field)
    mapping[header] = field
  }
  return mapping
}

/** Lignes du tableau « Association des colonnes ». */
export function describeColumns(headers, rows, mapping) {
  return headers.map((column, i) => {
    const field = mapping[column] ?? 'ignore'
    return {
      column,
      example: rows.find((row) => row[i])?.[i] ?? '',
      field,
      readByAi: READ_BY_AI[field] ?? null,
    }
  })
}

/** Vérifie une association envoyée par le front. */
export function validateMapping(headers, mapping) {
  const known = new Set(headers)
  const used = new Set()
  for (const [column, field] of Object.entries(mapping)) {
    if (!known.has(column)) throw new ImportError('INVALID_MAPPING', `La colonne « ${column} » n'existe pas dans le fichier.`)
    if (!FIELDS.includes(field)) throw new ImportError('INVALID_MAPPING', `Le champ « ${field} » est inconnu.`)
    if (field !== 'ignore' && used.has(field)) {
      throw new ImportError('INVALID_MAPPING', 'Un même champ Referow est associé à plusieurs colonnes.')
    }
    used.add(field)
  }
  if (!['email', 'linkedinUrl', 'firstName', 'lastName'].some((f) => used.has(f))) {
    throw new ImportError(
      'NO_USABLE_COLUMN',
      'Aucune colonne exploitable : associez au moins un email, une URL LinkedIn, un prénom ou un nom.',
    )
  }
}
