import { dedupKey, emailType, normalizeEmail, normalizeLinkedinUrl, parseConnectedOn } from './normalize.js'

const TEXT_FIELDS = ['firstName', 'lastName', 'company', 'jobTitle', 'linkedinUrl']
const MERGED_FIELDS = [...TEXT_FIELDS, 'email', 'connectedOn']

function readRow(row, columnIndex) {
  const cell = (field) => (columnIndex[field] === undefined ? '' : (row[columnIndex[field]] ?? '').trim())
  const contact = Object.fromEntries(TEXT_FIELDS.map((f) => [f, cell(f) || null]))
  contact.email = normalizeEmail(cell('email'))
  if (!normalizeLinkedinUrl(contact.linkedinUrl)) contact.linkedinUrl = null
  contact.connectedOn = parseConnectedOn(cell('connectedOn'))
  return contact
}

// La première valeur non vide l'emporte (EF-04).
function mergeInto(target, source) {
  for (const field of MERGED_FIELDS) {
    if (!target[field] && source[field]) target[field] = source[field]
  }
}

/** Tags de règle d'un contact : type d'email, et « À qualifier » sans poste ni société (CDC 8.4). */
export function ruleTagsFor(contact) {
  const tags = []
  const type = emailType(contact.email)
  if (type) tags.push({ dimension: 'typeEmail', value: type })
  // Sans poste ni société, l'IA n'a rien à lire : le contact est « À qualifier » (CDC 8.4).
  if (!contact.jobTitle && !contact.company) tags.push({ dimension: 'statut', value: 'À qualifier' })
  return tags
}

/**
 * Transforme les lignes du fichier en contacts uniques et calcule le bilan d'import (EF-08).
 * Une ligne rejoint une fiche existante si elle a le même email, sinon la même URL LinkedIn ;
 * sans l'un ni l'autre, si elle a les mêmes prénom, nom et société.
 */
export function buildContacts(headers, rows, mapping) {
  const columnIndex = {}
  headers.forEach((header, i) => {
    const field = mapping[header]
    if (field && field !== 'ignore') columnIndex[field] = i
  })

  const merged = []
  const byEmail = new Map()
  const byUrl = new Map()
  const byName = new Map()
  let ignored = 0

  for (const row of rows) {
    const contact = readRow(row, columnIndex)
    const key = dedupKey(contact)
    if (!key) {
      ignored++
      continue
    }

    const url = normalizeLinkedinUrl(contact.linkedinUrl)
    let existing = (contact.email && byEmail.get(contact.email)) || (url && byUrl.get(url))
    if (!existing && !contact.email && !url) existing = byName.get(key)

    if (existing) {
      mergeInto(existing, contact)
    } else {
      existing = contact
      merged.push(contact)
      if (!contact.email && !url) byName.set(key, contact)
    }
    if (existing.email) byEmail.set(existing.email, existing)
    const existingUrl = normalizeLinkedinUrl(existing.linkedinUrl)
    if (existingUrl) byUrl.set(existingUrl, existing)
  }

  const contacts = merged.map((c) => ({
    dedupKey: dedupKey(c),
    firstName: c.firstName,
    lastName: c.lastName,
    email: c.email,
    emailDomain: c.email ? c.email.split('@')[1] : null,
    company: c.company,
    jobTitle: c.jobTitle,
    connectedOn: c.connectedOn,
    linkedinUrl: c.linkedinUrl,
    ruleTags: ruleTagsFor(c),
  }))

  return {
    contacts,
    summary: {
      rowsRead: rows.length,
      duplicates: rows.length - ignored - contacts.length,
      withoutEmail: contacts.filter((c) => !c.email).length,
      ignored,
      unique: contacts.length,
    },
  }
}
