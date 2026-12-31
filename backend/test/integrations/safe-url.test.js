import { afterEach, describe, expect, test, vi } from 'vitest'
import { isPublicAddress, parseWebhookUrl, resolveSafeAddresses, UnsafeUrlError } from '../../src/integrations/safe-url.js'

const dns = vi.hoisted(() => ({ lookup: vi.fn() }))
vi.mock('node:dns/promises', () => ({ lookup: dns.lookup, default: { lookup: dns.lookup } }))

const check = async (raw) => resolveSafeAddresses(parseWebhookUrl(raw))

afterEach(() => {
  vi.unstubAllEnvs()
  dns.lookup.mockReset()
})

test.each([
  '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1', '127.0.0.1', '127.8.8.8', '169.254.169.254', '0.0.0.0',
  '100.64.0.1', '::1', '::', 'fc00::1', 'fd12::1', 'fe80::1', '::ffff:10.0.0.1', '::ffff:127.0.0.1', '64:ff9b::a00:1',
  '2002:7f00:1::',
])('%s est une adresse interne', (address) => expect(isPublicAddress(address)).toBe(false))

test.each(['93.184.215.14', '172.32.0.1', '8.8.8.8', '2606:4700::1111'])('%s est une adresse publique', (address) =>
  expect(isPublicAddress(address)).toBe(true),
)

describe('URL de webhook', () => {
  test.each([
    'http://exemple.test/hook', 'ftp://exemple.test', 'pas une url', 'https://user:mdp@exemple.test',
    'https://127.0.0.1/hook', 'https://[::1]/hook', 'https://[::ffff:10.0.0.1]/hook', 'https://2130706433/hook', 'https://0x7f.1/hook',
  ])('refuse %s', async (raw) => {
    await expect(check(raw)).rejects.toThrow(UnsafeUrlError)
    expect(dns.lookup).not.toHaveBeenCalled()
  })

  test('refuse un domaine dont une seule des adresses est interne', async () => {
    dns.lookup.mockResolvedValue([{ address: '93.184.215.14', family: 4 }, { address: '10.0.0.5', family: 4 }])
    await expect(check('https://exemple.test/hook')).rejects.toThrow(UnsafeUrlError)
  })

  test('accepte un domaine public', async () => {
    const addresses = [{ address: '93.184.215.14', family: 4 }]
    dns.lookup.mockResolvedValue(addresses)
    await expect(check('https://exemple.test/hook')).resolves.toEqual(addresses)
  })

  test("n'accepte http://localhost que si ALLOW_LOCAL_WEBHOOKS vaut true", async () => {
    dns.lookup.mockResolvedValue([{ address: '127.0.0.1', family: 4 }])
    await expect(check('http://localhost:5678/hook')).resolves.toHaveLength(1)
    // L'exception ne s'étend ni aux autres noms ni aux adresses.
    await expect(check('http://127.0.0.1:5678/hook')).rejects.toThrow(UnsafeUrlError)
    await expect(check('https://interne.test/hook')).rejects.toThrow(UnsafeUrlError)
    vi.stubEnv('ALLOW_LOCAL_WEBHOOKS', 'false')
    await expect(check('http://localhost:5678/hook')).rejects.toThrow(UnsafeUrlError)
  })
})
