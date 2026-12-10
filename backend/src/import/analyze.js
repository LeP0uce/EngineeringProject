import { buildContacts } from './dedupe.js'
import { describeColumns, detectFormat, FORMAT_LABELS, suggestMapping, validateMapping } from './formats.js'
import { readCsv } from './read-csv.js'

/**
 * Lit un fichier et prépare l'import : format, association (proposée ou fournie), contacts uniques et bilan.
 * Lève une ImportError si le fichier ou l'association ne sont pas exploitables.
 */
export function analyzeFile(buffer, mapping) {
  const { headers, rows } = readCsv(buffer)
  const format = detectFormat(headers)
  const effectiveMapping = mapping ?? suggestMapping(headers, format)
  validateMapping(headers, effectiveMapping)
  const { contacts, summary } = buildContacts(headers, rows, effectiveMapping)
  return {
    format,
    formatLabel: FORMAT_LABELS[format],
    headers,
    rowCount: rows.length,
    mapping: effectiveMapping,
    columns: describeColumns(headers, rows, effectiveMapping),
    contacts,
    summary,
  }
}
