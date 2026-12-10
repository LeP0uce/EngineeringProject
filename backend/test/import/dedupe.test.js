import { describe, expect, test } from 'vitest'
import { buildContacts } from '../../src/import/dedupe.js'

const HEADERS = ['First Name', 'Last Name', 'URL', 'Email Address', 'Company', 'Position', 'Connected On']
const MAPPING = {
  'First Name': 'firstName',
  'Last Name': 'lastName',
  URL: 'linkedinUrl',
  'Email Address': 'email',
  Company: 'company',
  Position: 'jobTitle',
  'Connected On': 'connectedOn',
}

const row = (first, last, url, email, company, position, connectedOn = '') => [first, last, url, email, company, position, connectedOn]

describe('buildContacts', () => {
  test('construit un contact complet avec ses tags de règle', () => {
    const { contacts } = buildContacts(HEADERS, [row('Camille', 'Laurent', 'https://www.linkedin.com/in/camille-laurent', 'C.Laurent@Banque-Horizon.fr', 'Banque Horizon', 'DSI', '12 Mar 2021')], MAPPING)
    expect(contacts).toEqual([
      {
        dedupKey: 'email:c.laurent@banque-horizon.fr',
        firstName: 'Camille',
        lastName: 'Laurent',
        email: 'c.laurent@banque-horizon.fr',
        emailDomain: 'banque-horizon.fr',
        company: 'Banque Horizon',
        jobTitle: 'DSI',
        connectedOn: '2021-03-12',
        linkedinUrl: 'https://www.linkedin.com/in/camille-laurent',
        ruleTags: [{ dimension: 'typeEmail', value: 'Email pro' }],
      },
    ])
  })

  test('fusionne deux lignes au même email (casse différente) en gardant les valeurs non vides', () => {
    const { contacts, summary } = buildContacts(
      HEADERS,
      [row('Camille', 'Laurent', '', 'camille@gmail.com', 'Banque Horizon', ''), row('', 'Laurent', '', 'CAMILLE@gmail.com', 'Autre', 'DSI')],
      MAPPING,
    )
    expect(contacts).toHaveLength(1)
    expect(contacts[0]).toMatchObject({ firstName: 'Camille', company: 'Banque Horizon', jobTitle: 'DSI' })
    expect(summary.duplicates).toBe(1)
  })

  test('fusionne les contacts sans email sur l’URL LinkedIn', () => {
    const { contacts, summary } = buildContacts(
      HEADERS,
      [row('Thomas', 'Nguyen', 'https://www.linkedin.com/in/thomas-nguyen/', '', '', ''), row('Thomas', 'Nguyen', 'http://linkedin.com/in/Thomas-Nguyen', '', 'Finéo', 'Head of Data')],
      MAPPING,
    )
    expect(contacts).toHaveLength(1)
    expect(contacts[0].dedupKey).toBe('linkedin:linkedin.com/in/thomas-nguyen')
    expect(contacts[0].company).toBe('Finéo')
    expect(summary).toMatchObject({ duplicates: 1, withoutEmail: 1, unique: 1 })
  })

  test('rattache une ligne sans email à la fiche qui a le même profil LinkedIn et un email', () => {
    const { contacts } = buildContacts(
      HEADERS,
      [row('Sarah', 'Benali', 'https://linkedin.com/in/sarah-b', 'sarah@verdane.fr', '', ''), row('Sarah', 'Benali', 'https://linkedin.com/in/sarah-b', '', 'Verdane', 'DAF')],
      MAPPING,
    )
    expect(contacts).toHaveLength(1)
    expect(contacts[0]).toMatchObject({ dedupKey: 'email:sarah@verdane.fr', company: 'Verdane', jobTitle: 'DAF' })
  })

  test('sans email ni URL, fusionne sur prénom + nom + société malgré les accents', () => {
    const { contacts } = buildContacts(
      HEADERS,
      [row('Hélène', 'Dupré', '', '', 'Société Générale', ''), row('helene', 'DUPRE', '', '', 'Societe Generale', 'Juriste')],
      MAPPING,
    )
    expect(contacts).toHaveLength(1)
    expect(contacts[0].jobTitle).toBe('Juriste')
  })

  test('ignore une ligne sans email, sans URL et sans nom', () => {
    const { contacts, summary } = buildContacts(HEADERS, [row('', '', '', '', 'Banque Horizon', 'DSI')], MAPPING)
    expect(contacts).toHaveLength(0)
    expect(summary).toEqual({ rowsRead: 1, duplicates: 0, withoutEmail: 0, ignored: 1, unique: 0 })
  })

  test('tague « À qualifier » un contact sans poste ni société (CDC 8.4), pas un contact sans email', () => {
    const { contacts } = buildContacts(
      HEADERS,
      [row('Léa', 'Fontaine', 'https://linkedin.com/in/lea', '', '', ''), row('Julien', 'Moreau', 'https://linkedin.com/in/julien', '', 'Studio Kappa', '')],
      MAPPING,
    )
    expect(contacts[0].ruleTags).toEqual([{ dimension: 'statut', value: 'À qualifier' }])
    expect(contacts[1].ruleTags).toEqual([])
  })

  test('export LinkedIn d’après le 20/12/2026 : tous « À qualifier », dédoublonnés par URL', () => {
    const headers = ['First Name', 'Last Name', 'URL', 'Connected On']
    const mapping = { 'First Name': 'firstName', 'Last Name': 'lastName', URL: 'linkedinUrl', 'Connected On': 'connectedOn' }
    const rows = [
      ['Camille', 'Laurent', 'https://www.linkedin.com/in/camille-laurent', '12 Mar 2021'],
      ['Thomas', 'Nguyen', 'https://www.linkedin.com/in/thomas-nguyen', '03 Jan 2019'],
      ['Camille', 'Laurent', 'https://www.linkedin.com/in/camille-laurent/', '12 Mar 2021'],
    ]
    const { contacts, summary } = buildContacts(headers, rows, mapping)
    expect(summary).toEqual({ rowsRead: 3, duplicates: 1, withoutEmail: 2, ignored: 0, unique: 2 })
    expect(contacts.every((c) => c.ruleTags.some((t) => t.value === 'À qualifier'))).toBe(true)
  })

  test('les compteurs du bilan sont cohérents', () => {
    const rows = [
      row('A', 'A', '', 'a@x.fr', 'X', 'P'),
      row('A', 'A', '', 'a@x.fr', 'X', 'P'),
      row('B', 'B', 'https://linkedin.com/in/b', '', 'X', 'P'),
      row('', '', '', '', '', ''),
      row('C', 'C', '', '', 'Y', 'Q'),
    ]
    const { summary } = buildContacts(HEADERS, rows, MAPPING)
    expect(summary).toEqual({ rowsRead: 5, duplicates: 1, withoutEmail: 2, ignored: 1, unique: 3 })
    expect(summary.rowsRead).toBe(summary.unique + summary.duplicates + summary.ignored)
  })

  test('une colonne ignorée n’est pas lue', () => {
    const { summary } = buildContacts(HEADERS, [row('A', 'A', '', 'a@x.fr', 'X', 'P')], { ...MAPPING, 'Email Address': 'ignore' })
    expect(summary.withoutEmail).toBe(1)
  })
})

describe('buildContacts : colonne URL qui n’est pas un profil LinkedIn', () => {
  test('ne fusionne pas trois personnes qui partagent le site de leur société', () => {
    const headers = ['Prénom', 'Nom', 'Société', 'URL']
    const mapping = { Prénom: 'firstName', Nom: 'lastName', Société: 'company', URL: 'linkedinUrl' }
    const rows = [
      ['Anne', 'Martin', 'Acme', 'https://acme.fr'],
      ['Paul', 'Durand', 'Acme', 'https://acme.fr'],
      ['Léa', 'Petit', 'Acme', 'https://acme.fr'],
    ]
    const { contacts, summary } = buildContacts(headers, rows, mapping)
    expect(summary).toMatchObject({ unique: 3, duplicates: 0 })
    expect(contacts.every((c) => c.linkedinUrl === null)).toBe(true)
  })
})
