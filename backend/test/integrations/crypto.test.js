import { expect, test } from 'vitest'
import { decryptConfig, encryptConfig, maskSecret } from '../../src/integrations/crypto.js'

const config = { url: 'https://exemple.test/hook', secret: 'un-secret-de-test-1234' }

test('chiffre puis déchiffre, avec un résultat différent à chaque fois', () => {
  const a = encryptConfig(config, 'id-1')
  expect(a).not.toContain('secret')
  expect(a).not.toBe(encryptConfig(config, 'id-1'))
  expect(decryptConfig(a, 'id-1')).toEqual(config)
})

test('refuse un texte modifié ou recopié sur une autre intégration', () => {
  const encrypted = encryptConfig(config, 'id-1')
  const parts = encrypted.split('.')
  parts[3] = (parts[3][0] === 'A' ? 'B' : 'A') + parts[3].slice(1)
  expect(() => decryptConfig(parts.join('.'), 'id-1')).toThrow()
  expect(() => decryptConfig(encrypted, 'id-2')).toThrow()
})

test('ne montre que les 4 derniers caractères du secret', () => {
  expect(maskSecret(config.secret)).toBe('••••••••1234')
})
