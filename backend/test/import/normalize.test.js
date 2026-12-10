import { describe, expect, test } from 'vitest'
import {
  dedupKey,
  emailType,
  normalizeEmail,
  normalizeLinkedinUrl,
  normalizeName,
  parseConnectedOn,
} from '../../src/import/normalize.js'

describe('normalizeEmail', () => {
  test('met en minuscules et retire les espaces', () => {
    expect(normalizeEmail('  Camille.Laurent@Banque-Horizon.FR ')).toBe('camille.laurent@banque-horizon.fr')
  })

  test('renvoie null pour une valeur vide ou qui n’est pas un email', () => {
    expect(normalizeEmail('')).toBeNull()
    expect(normalizeEmail(undefined)).toBeNull()
    expect(normalizeEmail('non communiqué')).toBeNull()
  })
})

describe('normalizeLinkedinUrl', () => {
  test('retire protocole, www, sous-domaine de pays, paramètres et slash final', () => {
    expect(normalizeLinkedinUrl('https://www.linkedin.com/in/Camille-L/?originalSubdomain=fr')).toBe('linkedin.com/in/camille-l')
    expect(normalizeLinkedinUrl('http://fr.linkedin.com/in/camille-l')).toBe('linkedin.com/in/camille-l')
    expect(normalizeLinkedinUrl('linkedin.com/in/camille-l#about')).toBe('linkedin.com/in/camille-l')
  })

  test('renvoie null pour une valeur vide', () => {
    expect(normalizeLinkedinUrl('  ')).toBeNull()
  })
})

describe('normalizeName', () => {
  test('retire accents, casse et espaces superflus', () => {
    expect(normalizeName('  Hélène   DUPRÉ ')).toBe('helene dupre')
  })
})

describe('parseConnectedOn', () => {
  test('lit les formats anglais, français, ISO et jj/mm/aaaa', () => {
    expect(parseConnectedOn('12 Mar 2021')).toBe('2021-03-12')
    expect(parseConnectedOn('3 juin 2019')).toBe('2019-06-03')
    expect(parseConnectedOn('1 févr. 2020')).toBe('2020-02-01')
    expect(parseConnectedOn('21 juil. 2018')).toBe('2018-07-21')
    expect(parseConnectedOn('2021-03-12')).toBe('2021-03-12')
    expect(parseConnectedOn('12/03/2021')).toBe('2021-03-12')
  })

  test('renvoie null pour une date vide, inconnue ou impossible', () => {
    expect(parseConnectedOn('')).toBeNull()
    expect(parseConnectedOn('hier')).toBeNull()
    expect(parseConnectedOn('31 Feb 2021')).toBeNull()
  })
})

describe('emailType', () => {
  test('distingue messagerie gratuite et domaine professionnel', () => {
    expect(emailType('camille@gmail.com')).toBe('Email perso')
    expect(emailType('camille@orange.fr')).toBe('Email perso')
    expect(emailType('c.laurent@banque-horizon.fr')).toBe('Email pro')
    expect(emailType(null)).toBeNull()
  })
})

describe('dedupKey', () => {
  test('utilise l’email, sinon l’URL LinkedIn, sinon prénom + nom + société', () => {
    expect(dedupKey({ email: 'a@b.fr', linkedinUrl: 'https://linkedin.com/in/a' })).toBe('email:a@b.fr')
    expect(dedupKey({ email: null, linkedinUrl: 'https://www.linkedin.com/in/A/' })).toBe('linkedin:linkedin.com/in/a')
    expect(dedupKey({ firstName: 'Hélène', lastName: 'Dupré', company: 'Société Générale' })).toBe(
      'name:helene|dupre|societe generale',
    )
  })

  test('renvoie null quand rien n’identifie le contact', () => {
    expect(dedupKey({ company: 'Banque Horizon', jobTitle: 'DSI' })).toBeNull()
  })
})

describe('normalizeLinkedinUrl : seulement les profils LinkedIn', () => {
  test('renvoie null pour un site web ou une valeur de remplissage', () => {
    expect(normalizeLinkedinUrl('https://acme.fr')).toBeNull()
    expect(normalizeLinkedinUrl('N/A')).toBeNull()
    expect(normalizeLinkedinUrl('-')).toBeNull()
    expect(normalizeLinkedinUrl('https://www.linkedin.com/company/acme')).toBeNull()
  })

  test('accepte les profils /in/ et /pub/', () => {
    expect(normalizeLinkedinUrl('https://www.linkedin.com/pub/camille-l/1/2/3')).toBe('linkedin.com/pub/camille-l')
  })
})
