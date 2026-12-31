import { lookup } from 'node:dns/promises'
import { BlockList, isIP } from 'node:net'

export class UnsafeUrlError extends Error {}

const BLOCKED_IPV4 = [
  ['0.0.0.0', 8], // « cette machine »
  ['10.0.0.0', 8],
  ['100.64.0.0', 10], // réseau interne des opérateurs (CGNAT)
  ['127.0.0.0', 8],
  ['169.254.0.0', 16], // link-local, dont les métadonnées des clouds
  ['172.16.0.0', 12],
  ['192.0.0.0', 24],
  ['192.168.0.0', 16],
  ['198.18.0.0', 15],
  ['224.0.0.0', 4], // multicast
  ['240.0.0.0', 4], // réservé et broadcast
]
// Seul 2000::/3 est routable sur Internet : ::1, fc00::/7, fe80::/10 et ::ffff:0:0/96 sont donc exclus d'office.
// Restent à refuser les plages qui encapsulent une adresse IPv4 et celle de documentation.
const BLOCKED_IPV6 = [
  ['2001::', 32],
  ['2001:db8::', 32],
  ['2002::', 16],
]

const subnets = (list, family) => {
  const block = new BlockList()
  for (const [net, prefix] of list) block.addSubnet(net, prefix, family)
  return block
}
const blocked4 = subnets(BLOCKED_IPV4, 'ipv4')
const blocked6 = subnets(BLOCKED_IPV6, 'ipv6')
const global6 = subnets([['2000::', 3]], 'ipv6')
const loopback4 = subnets([['127.0.0.0', 8]], 'ipv4')

export function isPublicAddress(address) {
  const family = isIP(address)
  if (family === 4) return !blocked4.check(address, 'ipv4')
  if (family === 6) return global6.check(address, 'ipv6') && !blocked6.check(address, 'ipv6')
  return false
}

const isLoopback = (address) => address === '::1' || (isIP(address) === 4 && loopback4.check(address, 'ipv4'))

// Exception de développement : http://localhost, et rien d'autre.
const isAllowedLocal = (url) =>
  process.env.ALLOW_LOCAL_WEBHOOKS === 'true' && url.protocol === 'http:' && url.hostname === 'localhost'

export function parseWebhookUrl(raw) {
  let url
  try {
    url = new URL(raw)
  } catch {
    throw new UnsafeUrlError("L'URL du webhook est invalide.")
  }
  if (url.username || url.password) throw new UnsafeUrlError("L'URL ne doit pas contenir d'identifiants.")
  if (url.protocol !== 'https:' && !isAllowedLocal(url)) throw new UnsafeUrlError("L'URL doit commencer par https://.")
  return url
}

/**
 * Résout le nom de domaine et vérifie toutes ses adresses. L'appel HTTP doit se connecter aux adresses renvoyées,
 * sans nouvelle résolution : sinon le DNS pourrait répondre une adresse interne entre le contrôle et l'appel.
 * @returns {Promise<{ address: string, family: number }[]>}
 */
export async function resolveSafeAddresses(url) {
  const host = url.hostname.replace(/^\[|\]$/g, '')
  const addresses = isIP(host) ? [{ address: host, family: isIP(host) }] : await lookup(host, { all: true })
  const accepted = isAllowedLocal(url) ? isLoopback : isPublicAddress
  if (!addresses.length || !addresses.every(({ address }) => accepted(address))) {
    throw new UnsafeUrlError("L'URL pointe vers une adresse interne, ce qui n'est pas autorisé.")
  }
  return addresses
}
