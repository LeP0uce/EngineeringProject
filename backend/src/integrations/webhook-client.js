import http from 'node:http'
import https from 'node:https'
import { setTimeout as wait } from 'node:timers/promises'
import { parseWebhookUrl, resolveSafeAddresses, UnsafeUrlError } from './safe-url.js'

const TIMEOUT_MS = 10_000
const RETRY_DELAYS_MS = [1000, 2000]
const MAX_RESPONSE_BYTES = 4096
const EXCERPT_LENGTH = 500

// Lit le début de la réponse et abandonne le reste : un outil ne peut pas remplir la mémoire du serveur.
async function readStart(res) {
  const chunks = []
  let size = 0
  for await (const chunk of res) {
    chunks.push(chunk)
    size += chunk.length
    if (size >= MAX_RESPONSE_BYTES) break
  }
  return Buffer.concat(chunks).subarray(0, MAX_RESPONSE_BYTES).toString('utf8')
}

function post(url, addresses, { headers, body, signal }) {
  const client = url.protocol === 'https:' ? https : http
  // Connexion aux adresses déjà vérifiées, sans repasser par le DNS.
  const lookup = (_host, options, callback) =>
    options.all ? callback(null, addresses) : callback(null, addresses[0].address, addresses[0].family)

  return new Promise((resolve, reject) => {
    // http(s).request ne suit jamais les redirections : un 3xx est renvoyé tel quel.
    const req = client.request(url, { method: 'POST', headers, lookup, signal, agent: false }, (res) => {
      readStart(res).then((text) => resolve({ status: res.statusCode, text }), reject)
    })
    req.on('error', reject)
    req.end(body)
  })
}

async function attempt(rawUrl, { headers, body, timeoutMs }) {
  const signal = AbortSignal.timeout(timeoutMs)
  const timedOut = new Promise((_, reject) => {
    signal.addEventListener('abort', () => reject(signal.reason), { once: true })
  })
  timedOut.catch(() => {})
  const call = async () => {
    const url = parseWebhookUrl(rawUrl)
    return post(url, await resolveSafeAddresses(url), { headers, body, signal })
  }
  try {
    // Le délai couvre aussi la résolution DNS, qui n'accepte pas de signal.
    const { status, text } = await Promise.race([call(), timedOut])
    const ok = status >= 200 && status < 300
    return {
      ok,
      httpStatus: status,
      text,
      error: ok ? null : `L'outil a répondu avec le code HTTP ${status}.`,
      retryable: status === 429 || status >= 500,
    }
  } catch (err) {
    const failure = { ok: false, httpStatus: null, text: null }
    if (err instanceof UnsafeUrlError) return { ...failure, error: err.message, retryable: false }
    if (signal.aborted) return { ...failure, error: `Pas de réponse en ${timeoutMs / 1000} s.`, retryable: true }
    return { ...failure, error: `Erreur réseau (${err.code ?? 'inconnue'}).`, retryable: true }
  }
}

// Le secret ne doit pas ressortir dans l'historique si l'outil renvoie nos en-têtes (cas des services d'écho).
const excerpt = (text, secret) =>
  text ? text.replaceAll(secret, '[secret masqué]').replaceAll('\0', '').slice(0, EXCERPT_LENGTH) : null

/**
 * Envoie un message au webhook. Réessaie (1 s puis 2 s) sur erreur réseau, délai dépassé, 429 ou 5xx uniquement.
 * Ne lève pas d'exception pour un échec d'envoi : il est décrit dans le résultat.
 */
export async function postWebhook(
  { url, secret, deliveryId, payload },
  { timeoutMs = TIMEOUT_MS, retryDelaysMs = RETRY_DELAYS_MS, sleep = wait } = {},
) {
  const body = JSON.stringify(payload)
  const headers = {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(body),
    'X-Referow-Secret': secret,
    'X-Referow-Delivery': deliveryId,
  }
  for (let attempts = 1; ; attempts++) {
    const result = await attempt(url, { headers, body, timeoutMs })
    if (result.ok || !result.retryable || attempts > retryDelaysMs.length) {
      const { ok, httpStatus, error, text } = result
      return { ok, httpStatus, error, attempts, responseExcerpt: excerpt(text, secret) }
    }
    await sleep(retryDelaysMs[attempts - 1])
  }
}
