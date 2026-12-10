// Génère un export LinkedIn fictif (Connections.csv) pour le développement, les tests et la démo.
// Aucune donnée réelle : noms, sociétés et emails sont inventés (Faker, locale fr, graine fixe).
//
// Usage : npm run fixtures -- <nombre> [--apres-dec-2026]
//   --apres-dec-2026 : format de l'export LinkedIn à partir du 20/12/2026 (ni email, ni société, ni poste)

import { mkdirSync, writeFileSync } from 'node:fs'
import { fakerFR as faker } from '@faker-js/faker'

const count = Number.parseInt(process.argv[2], 10)
const postDec2026 = process.argv.includes('--apres-dec-2026')
if (!Number.isFinite(count) || count < 1) {
  console.error('Usage : npm run fixtures -- <nombre> [--apres-dec-2026]')
  process.exit(1)
}

faker.seed(25002)

const JOB_TITLES = [
  'Directeur des systèmes d’information', 'Directrice des systèmes d’information', 'DSI', 'CTO', 'CIO',
  'Responsable infrastructure', 'Head of Data', 'Data Engineer', 'Développeur full-stack', 'Architecte cloud',
  'Chef de projet IT', 'Product Owner', 'Directeur administratif et financier', 'Directrice financière', 'CFO',
  'Contrôleur de gestion', 'Comptable', 'Trésorier', 'Directeur commercial', 'Directrice commerciale',
  'Business Developer', 'Key Account Manager', 'Ingénieur commercial', 'Sales Manager', 'Account Executive',
  'Directrice marketing', 'CMO', 'Responsable marketing digital', 'Growth Hacker', 'Chargée de communication',
  'Community Manager', 'Directeur des achats', 'Responsable achats', 'Acheteur', 'Procurement Manager',
  'DRH', 'Responsable RH', 'Talent Acquisition Manager', 'Chargée de recrutement', 'HR Business Partner',
  'Président', 'Directeur général', 'CEO', 'Fondateur', 'Co-fondatrice', 'Gérant', 'Managing Director',
  'Consultant', 'Consultante BI', 'Senior Manager', 'Associé', 'Juriste', 'Office Manager', 'Assistante de direction',
  'Ingénieur qualité', 'Responsable logistique', 'Supply Chain Manager', 'Étudiant', 'Stagiaire', 'Freelance',
]

const SECTOR_WORDS = [
  'Banque', 'Assurances', 'Santé', 'Industrie', 'Logiciels', 'Conseil', 'Distribution', 'Logistique',
  'Énergie', 'Immobilier', 'Télécom', 'Pharma', 'Agro', 'Médias', 'Formation', 'BTP',
]

const FREEMAIL = ['gmail.com', 'hotmail.fr', 'yahoo.fr', 'orange.fr', 'outlook.com', 'free.fr', 'icloud.com']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const slug = (s) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

const csvCell = (value) => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value)

function company() {
  return faker.helpers.maybe(() => `${faker.person.lastName()} ${faker.helpers.arrayElement(SECTOR_WORDS)}`, { probability: 0.4 })
    ?? faker.company.name()
}

function connectedOn() {
  const d = faker.date.between({ from: '2008-01-01', to: '2026-12-01' })
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

function contact() {
  const firstName = faker.person.firstName()
  const lastName = faker.person.lastName()
  const url = `https://www.linkedin.com/in/${slug(`${firstName}-${lastName}`)}-${faker.string.alphanumeric({ length: 6, casing: 'lower' })}`
  // Environ 3 % de relations sans poste ni société (profils incomplets) : elles seront « À qualifier ».
  const incomplete = faker.datatype.boolean({ probability: 0.03 })
  const org = incomplete ? '' : company()
  const position = incomplete ? '' : faker.helpers.arrayElement(JOB_TITLES)
  // Seule une minorité de relations partage son email dans l'export LinkedIn (~12 %).
  let email = ''
  if (faker.datatype.boolean({ probability: 0.12 })) {
    const local = `${slug(firstName)}.${slug(lastName)}`
    const domain = org && faker.datatype.boolean({ probability: 0.6 }) ? `${slug(org).slice(0, 20)}.fr` : faker.helpers.arrayElement(FREEMAIL)
    email = `${local}@${domain}`
  }
  return { firstName, lastName, url, email, company: org, position, connectedOn: connectedOn() }
}

const rows = []
while (rows.length < count) {
  // Environ 1 % de doublons : la même relation présente deux fois, avec de petites variations.
  if (rows.length > 10 && faker.datatype.boolean({ probability: 0.01 })) {
    const original = faker.helpers.arrayElement(rows)
    rows.push({ ...original, email: original.email.toUpperCase(), url: `${original.url}/` })
  } else {
    rows.push(contact())
  }
}

const header = postDec2026
  ? ['First Name', 'Last Name', 'URL', 'Connected On']
  : ['First Name', 'Last Name', 'URL', 'Email Address', 'Company', 'Position', 'Connected On']
const fields = postDec2026
  ? ['firstName', 'lastName', 'url', 'connectedOn']
  : ['firstName', 'lastName', 'url', 'email', 'company', 'position', 'connectedOn']

const notes = [
  'Notes:',
  '"When exporting your connection data, you may notice that some of the email addresses are missing. You will only see email addresses for connections who have allowed their connections to see or download their email address using this setting https://www.linkedin.com/psettings/privacy/email. You can learn more here https://www.linkedin.com/help/linkedin/answer/261"',
  '',
]
const lines = [...notes, header.join(','), ...rows.map((r) => fields.map((f) => csvCell(r[f])).join(','))]

const dir = new URL('../fixtures/', import.meta.url)
mkdirSync(dir, { recursive: true })
const file = new URL(`linkedin_connections_${count}${postDec2026 ? '_apres-dec-2026' : ''}.csv`, dir)
writeFileSync(file, `${lines.join('\n')}\n`)
console.log(`${count} relations fictives écrites dans ${file.pathname.replace(/^\/([A-Za-z]:)/, '$1')}`)
