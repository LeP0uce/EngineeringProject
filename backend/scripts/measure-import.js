// Chronomètre un import complet (aperçu + confirmation) sur l'API locale.
// Usage : node scripts/measure-import.js <fichier.csv> [http://localhost:3000]

import { readFileSync } from 'node:fs'
import { basename } from 'node:path'

const [file, base = 'http://localhost:3000'] = process.argv.slice(2)
if (!file) {
  console.error('Usage : node scripts/measure-import.js <fichier.csv> [url de l’API]')
  process.exit(1)
}

async function call(path, init) {
  const res = await fetch(`${base}${path}`, init)
  const body = await res.json()
  if (!res.ok) throw new Error(`${path} → ${res.status} ${JSON.stringify(body)}`)
  return body
}

const form = new FormData()
form.append('file', new Blob([readFileSync(file)], { type: 'text/csv' }), basename(file))

const t0 = performance.now()
const preview = await call('/api/imports', { method: 'POST', body: form })
const t1 = performance.now()
const done = await call(`/api/imports/${preview.id}/confirm`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ mapping: preview.mapping, consent: true, listTag: 'Mesure de performance' }),
})
const t2 = performance.now()

const s = (ms) => `${(ms / 1000).toFixed(1)} s`
console.log(`Format détecté : ${preview.formatLabel}`)
console.log('Bilan :', done.summary)
console.log(`Aperçu : ${s(t1 - t0)} · Confirmation : ${s(t2 - t1)} · Total : ${s(t2 - t0)}`)
