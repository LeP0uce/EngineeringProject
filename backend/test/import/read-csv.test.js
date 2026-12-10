import { describe, expect, test } from 'vitest'
import { readCsv } from '../../src/import/read-csv.js'

const LINKEDIN = [
  'Notes:',
  '"When exporting your connection data, you may notice that some of the email addresses are missing. You will only see email addresses for connections who have allowed their connections to see or download their email address using this setting https://www.linkedin.com/psettings/privacy/email. You can learn more here https://www.linkedin.com/help/linkedin/answer/261"',
  '',
  'First Name,Last Name,URL,Email Address,Company,Position,Connected On',
  'Camille,Laurent,https://www.linkedin.com/in/camille-laurent,c.laurent@banque-horizon.fr,Banque Horizon,Directrice des systèmes d’information,12 Mar 2021',
  'Thomas,Nguyen,https://www.linkedin.com/in/thomas-nguyen,,Finéo Assurances,Head of Data,03 Jan 2019',
  '',
  'Sarah,Benali,https://www.linkedin.com/in/sarah-benali,,Verdane Industrie,"Directrice financière, Groupe",20 Jun 2016',
  'Karim,Haddad,https://www.linkedin.com/in/karim-haddad,,Nexo Logistique,"Directeur commercial',
  'Europe du Sud",01 Feb 2024',
].join('\r\n')

describe('readCsv', () => {
  test('ignore le bloc de notes en tête de l’export LinkedIn', () => {
    const { headers, rows, delimiter } = readCsv(Buffer.from(LINKEDIN, 'utf-8'))
    expect(headers[0]).toBe('First Name')
    expect(headers).toHaveLength(7)
    expect(delimiter).toBe(',')
    expect(rows).toHaveLength(4)
  })

  test('garde intact un champ entre guillemets contenant une virgule ou un retour à la ligne', () => {
    const { rows } = readCsv(Buffer.from(LINKEDIN, 'utf-8'))
    expect(rows[2][5]).toBe('Directrice financière, Groupe')
    expect(rows[3][5]).toBe('Directeur commercial\nEurope du Sud')
    expect(rows[3][6]).toBe('01 Feb 2024')
  })

  test('lit un CSV Excel Windows-1252 séparé par des points-virgules', () => {
    const text = 'Prénom;Nom;Adresse de messagerie;Société\r\nHélène;Dupré;h.dupre@exemple.fr;Société Générale\r\n'
    const { headers, rows, delimiter, encoding } = readCsv(Buffer.from(text, 'latin1'))
    expect(delimiter).toBe(';')
    expect(encoding).toBe('windows-1252')
    expect(headers[0]).toBe('Prénom')
    expect(rows[0][0]).toBe('Hélène')
    expect(rows[0][3]).toBe('Société Générale')
  })

  test('décode les caractères propres à Windows-1252 (apostrophe typographique, œ)', () => {
    const buf = Buffer.concat([Buffer.from('Poste\r\nChef d', 'latin1'), Buffer.from([0x92]), Buffer.from('uvre c', 'latin1'), Buffer.from([0x9c]), Buffer.from('ur\r\n', 'latin1')])
    const { rows } = readCsv(buf)
    expect(rows[0][0]).toBe('Chef d’uvre cœur')
  })

  test('retire le BOM UTF-8 de la première colonne', () => {
    const text = '﻿First Name,Last Name,E-mail 1 - Value\nJulie,Roux,julie@exemple.fr\n'
    const { headers, encoding } = readCsv(Buffer.from(text, 'utf-8'))
    expect(headers[0]).toBe('First Name')
    expect(encoding).toBe('utf-8')
  })

  test('détecte la tabulation comme séparateur', () => {
    const { headers, delimiter } = readCsv(Buffer.from('Nom\tEmail\nRoux\tj@exemple.fr\n'))
    expect(delimiter).toBe('\t')
    expect(headers).toEqual(['Nom', 'Email'])
  })

  test('ignore les lignes entièrement vides, y compris faites de séparateurs', () => {
    const { rows } = readCsv(Buffer.from('Nom,Email\nRoux,j@exemple.fr\n,\n\nMartin,m@exemple.fr\n'))
    expect(rows).toEqual([
      ['Roux', 'j@exemple.fr'],
      ['Martin', 'm@exemple.fr'],
    ])
  })

  test('refuse un fichier vide', () => {
    expect(() => readCsv(Buffer.alloc(0))).toThrow(expect.objectContaining({ code: 'EMPTY_FILE' }))
    expect(() => readCsv(Buffer.from('\r\n\r\n'))).toThrow(expect.objectContaining({ code: 'EMPTY_FILE' }))
  })

  test('refuse un fichier binaire', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52])
    expect(() => readCsv(png)).toThrow(expect.objectContaining({ code: 'UNREADABLE_FILE' }))
  })
})
