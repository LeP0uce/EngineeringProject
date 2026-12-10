import { FREEMAIL_DOMAINS } from './freemail.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Préfixes de mois, anglais et français, sans accents ni point (les plus longs d'abord).
const MONTHS = [
  ['janv', 1], ['jan', 1], ['feb', 2], ['fev', 2], ['mars', 3], ['mar', 3], ['apr', 4], ['avr', 4],
  ['may', 5], ['mai', 5], ['juin', 6], ['jun', 6], ['juil', 7], ['jul', 7], ['aug', 8], ['aou', 8],
  ['sep', 9], ['oct', 10], ['nov', 11], ['dec', 12],
]

const stripAccents = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '')

export function normalizeEmail(value) {
  const email = (value ?? '').replace(/^mailto:/i, '').replace(/\s+/g, '').toLowerCase()
  return EMAIL_PATTERN.test(email) ? email : null
}

/**
 * URL de profil réduite à sa forme canonique, pour le dédoublonnage : linkedin.com/in/<id>.
 * Tout ce qui n'est pas un profil LinkedIn (site de la société, « N/A »…) renvoie null :
 * sinon des personnes différentes partageant la même valeur seraient fusionnées.
 */
export function normalizeLinkedinUrl(value) {
  const url = (value ?? '')
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/[?#].*$/, '')
    .replace(/^(www|[a-z]{2})\.linkedin\.com/, 'linkedin.com')
    .replace(/\/+$/, '')
  return url.match(/^linkedin\.com\/(in|pub)\/[^/]+/)?.[0] ?? null
}

export function normalizeName(value) {
  return stripAccents(value ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function isoDate(year, month, day) {
  const d = new Date(Date.UTC(year, month - 1, day))
  if (d.getUTCFullYear() !== year || d.getUTCMonth() !== month - 1 || d.getUTCDate() !== day) return null
  return d.toISOString().slice(0, 10)
}

/** Date de connexion → 'AAAA-MM-JJ', ou null si illisible. */
export function parseConnectedOn(value) {
  const s = stripAccents(value ?? '').toLowerCase().trim()
  let m
  if ((m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return isoDate(+m[1], +m[2], +m[3])
  if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) return isoDate(+m[3], +m[2], +m[1])
  if ((m = s.match(/^(\d{1,2})\s+([a-z]+)\.?\s+(\d{4})$/))) {
    const month = MONTHS.find(([prefix]) => m[2].startsWith(prefix))?.[1]
    return month ? isoDate(+m[3], month, +m[1]) : null
  }
  return null
}

export function emailType(email) {
  if (!email) return null
  return FREEMAIL_DOMAINS.has(email.split('@')[1]) ? 'Email perso' : 'Email pro'
}

/** Clé de dédoublonnage : email, sinon URL LinkedIn, sinon prénom + nom + société (EF-04, EF-05). */
export function dedupKey(contact) {
  const email = normalizeEmail(contact.email)
  if (email) return `email:${email}`
  const url = normalizeLinkedinUrl(contact.linkedinUrl)
  if (url) return `linkedin:${url}`
  if (contact.firstName || contact.lastName) {
    return `name:${[contact.firstName, contact.lastName, contact.company].map(normalizeName).join('|')}`
  }
  return null
}
