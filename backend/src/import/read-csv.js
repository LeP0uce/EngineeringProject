import { parse } from 'csv-parse/sync'
import iconv from 'iconv-lite'
import { ImportError } from './errors.js'

const DELIMITERS = [',', ';', '\t']

// UTF-8 strict d'abord ; s'il échoue, le fichier vient d'Excel ou d'Outlook sous Windows (Windows-1252).
function decode(buffer) {
  try {
    return { text: new TextDecoder('utf-8', { fatal: true }).decode(buffer), encoding: 'utf-8' }
  } catch {
    // iconv-lite plutôt que TextDecoder : Node décode « windows-1252 » comme du Latin-1 (’, œ, € perdus).
    return { text: iconv.decode(buffer, 'windows-1252'), encoding: 'windows-1252' }
  }
}

// L'export LinkedIn commence par un paragraphe « Notes: » suivi d'une ligne vide, avant l'en-tête.
function skipLinkedinNotes(text) {
  const lines = text.split('\n')
  if (!lines[0].trim().startsWith('Notes:')) return text
  const blank = lines.findIndex((line, i) => i > 0 && line.trim() === '')
  return blank === -1 ? text : lines.slice(blank + 1).join('\n')
}

function detectDelimiter(text) {
  const headerLine = text.split('\n').find((line) => line.trim() !== '') ?? ''
  const counts = DELIMITERS.map((d) => headerLine.split(d).length - 1)
  const best = Math.max(...counts)
  return best === 0 ? ',' : DELIMITERS[counts.indexOf(best)]
}

/**
 * Lit un CSV brut : encodage, notes LinkedIn, séparateur, guillemets.
 * @returns {{ headers: string[], rows: string[][], encoding: string, delimiter: string }}
 */
export function readCsv(buffer) {
  if (!buffer?.length) throw new ImportError('EMPTY_FILE', 'Le fichier est vide.')

  const { text: raw, encoding } = decode(buffer)
  if (raw.includes('\u0000')) {
    throw new ImportError('UNREADABLE_FILE', "Ce fichier n'est pas un CSV lisible. Exportez vos contacts au format CSV.")
  }

  // Fins de ligne normalisées : les exports Windows (\r\n) et Mac (\r) se lisent comme les autres.
  const text = skipLinkedinNotes(raw.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'))
  const delimiter = detectDelimiter(text)

  let records
  try {
    records = parse(text, {
      delimiter,
      bom: true,
      relax_column_count: true,
      relax_quotes: true,
      skip_empty_lines: true,
      trim: true,
    })
  } catch {
    throw new ImportError('UNREADABLE_FILE', "Ce fichier n'est pas un CSV lisible. Exportez vos contacts au format CSV.")
  }

  const nonEmpty = records.filter((row) => row.some((cell) => cell !== ''))
  if (nonEmpty.length === 0) throw new ImportError('EMPTY_FILE', 'Le fichier est vide.')

  const [headers, ...rows] = nonEmpty
  return { headers, rows, encoding, delimiter }
}
