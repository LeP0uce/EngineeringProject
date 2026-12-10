import { describe, expect, test } from 'vitest'
import { describeColumns, detectFormat, FORMAT_LABELS, suggestMapping, validateMapping } from '../../src/import/formats.js'

const LINKEDIN = ['First Name', 'Last Name', 'URL', 'Email Address', 'Company', 'Position', 'Connected On']
// Export LinkedIn à partir du 20/12/2026 : ni email, ni société, ni poste.
const LINKEDIN_POST_DEC_2026 = ['First Name', 'Last Name', 'URL', 'Connected On']
const OUTLOOK_EN = ['First Name', 'Middle Name', 'Last Name', 'Title', 'Suffix', 'E-mail Address', 'E-mail 2 Address', 'Company', 'Department', 'Job Title']
const OUTLOOK_FR = ['Prénom', 'Deuxième prénom', 'Nom', 'Titre', 'Suffixe', 'Adresse de messagerie', 'Adresse de messagerie 2', 'Société', 'Service', 'Fonction']
const GMAIL = ['First Name', 'Middle Name', 'Last Name', 'Notes', 'Labels', 'E-mail 1 - Label', 'E-mail 1 - Value', 'E-mail 2 - Value', 'Organization Name', 'Organization Title']
const GMAIL_OLD = ['Name', 'Given Name', 'Additional Name', 'Family Name', 'E-mail 1 - Type', 'E-mail 1 - Value', 'Organization 1 - Name', 'Organization 1 - Title']

describe('detectFormat', () => {
  test('reconnaît les exports LinkedIn, avant et après le 20/12/2026', () => {
    expect(detectFormat(LINKEDIN)).toBe('linkedin')
    expect(detectFormat(LINKEDIN_POST_DEC_2026)).toBe('linkedin')
  })

  test('reconnaît Outlook en anglais et en français', () => {
    expect(detectFormat(OUTLOOK_EN)).toBe('outlook')
    expect(detectFormat(OUTLOOK_FR)).toBe('outlook')
  })

  test('reconnaît Google Contacts (Gmail), nouveau et ancien format', () => {
    expect(detectFormat(GMAIL)).toBe('gmail')
    expect(detectFormat(GMAIL_OLD)).toBe('gmail')
  })

  test('classe le reste en CSV libre', () => {
    expect(detectFormat(['Prénom', 'Nom', 'Mail'])).toBe('csv')
  })

  test('fournit un libellé lisible par format', () => {
    expect(FORMAT_LABELS).toEqual({ linkedin: 'LinkedIn', outlook: 'Outlook', gmail: 'Gmail', csv: 'CSV libre' })
  })
})

describe('suggestMapping', () => {
  test('associe toutes les colonnes de l’export LinkedIn', () => {
    expect(suggestMapping(LINKEDIN, 'linkedin')).toEqual({
      'First Name': 'firstName',
      'Last Name': 'lastName',
      URL: 'linkedinUrl',
      'Email Address': 'email',
      Company: 'company',
      Position: 'jobTitle',
      'Connected On': 'connectedOn',
    })
  })

  test('Outlook : « Title » / « Titre » est la civilité, le poste est « Job Title » / « Fonction »', () => {
    const en = suggestMapping(OUTLOOK_EN, 'outlook')
    expect(en).toMatchObject({ 'E-mail Address': 'email', Company: 'company', 'Job Title': 'jobTitle', Title: 'ignore', 'E-mail 2 Address': 'ignore' })
    const fr = suggestMapping(OUTLOOK_FR, 'outlook')
    expect(fr).toMatchObject({ Prénom: 'firstName', Nom: 'lastName', 'Adresse de messagerie': 'email', Société: 'company', Fonction: 'jobTitle', Titre: 'ignore' })
  })

  test('Gmail : premier email, organisation et intitulé', () => {
    expect(suggestMapping(GMAIL, 'gmail')).toMatchObject({
      'First Name': 'firstName',
      'E-mail 1 - Value': 'email',
      'E-mail 2 - Value': 'ignore',
      'Organization Name': 'company',
      'Organization Title': 'jobTitle',
      Notes: 'ignore',
    })
    expect(suggestMapping(GMAIL_OLD, 'gmail')).toMatchObject({
      Name: 'ignore',
      'Given Name': 'firstName',
      'Family Name': 'lastName',
      'Organization 1 - Name': 'company',
      'Organization 1 - Title': 'jobTitle',
    })
  })

  test('CSV libre : devine par synonymes, sans casse ni accents', () => {
    expect(suggestMapping(['PRENOM', 'Nom', 'Mail', 'Entreprise', 'Fonction', 'Téléphone'], 'csv')).toEqual({
      PRENOM: 'firstName',
      Nom: 'lastName',
      Mail: 'email',
      Entreprise: 'company',
      Fonction: 'jobTitle',
      Téléphone: 'ignore',
    })
  })

  test('n’associe un champ qu’à une seule colonne', () => {
    expect(suggestMapping(['Email', 'Mail'], 'csv')).toEqual({ Email: 'email', Mail: 'ignore' })
  })
})

describe('describeColumns', () => {
  test('donne un exemple non vide et ce que l’IA en lit', () => {
    const rows = [
      ['Camille', '', '', '', 'Banque Horizon', 'DSI', '12 Mar 2021'],
      ['Thomas', '', '', 'thomas@finéo.fr', 'Finéo', 'Head of Data', '03 Jan 2019'],
    ]
    const cols = describeColumns(LINKEDIN, rows, suggestMapping(LINKEDIN, 'linkedin'))
    expect(cols[0]).toEqual({ column: 'First Name', example: 'Camille', field: 'firstName', readByAi: null })
    expect(cols[3]).toEqual({ column: 'Email Address', example: 'thomas@finéo.fr', field: 'email', readByAi: 'email pro ou perso' })
    expect(cols[4].readByAi).toBe('secteur')
    expect(cols[5].readByAi).toBe('fonction et niveau')
    expect(cols[6].readByAi).toBe('ancienneté')
    expect(cols[2].example).toBe('')
  })
})

describe('validateMapping', () => {
  test('refuse une colonne qui n’existe pas dans le fichier ou un champ inconnu', () => {
    expect(() => validateMapping(LINKEDIN, { Foo: 'email' })).toThrow(expect.objectContaining({ code: 'INVALID_MAPPING' }))
    expect(() => validateMapping(LINKEDIN, { URL: 'telephone' })).toThrow(expect.objectContaining({ code: 'INVALID_MAPPING' }))
  })

  test('refuse un champ associé à deux colonnes', () => {
    expect(() => validateMapping(LINKEDIN, { 'First Name': 'email', 'Email Address': 'email' })).toThrow(
      expect.objectContaining({ code: 'INVALID_MAPPING' }),
    )
  })

  test('exige au moins un identifiant : email, URL LinkedIn, prénom ou nom', () => {
    expect(() => validateMapping(LINKEDIN, { Company: 'company', Position: 'jobTitle' })).toThrow(
      expect.objectContaining({ code: 'NO_USABLE_COLUMN' }),
    )
    expect(() => validateMapping(LINKEDIN, { URL: 'linkedinUrl' })).not.toThrow()
  })
})
