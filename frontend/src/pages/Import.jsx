import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { FileText, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { PageHeader, Select } from '@/components/kit.jsx'
import { cn } from '@/lib/utils'
import { confirmImport, FIELD_LABELS, previewImport, READ_BY_AI, uploadImport } from '@/lib/api.js'
import { formatNumber } from '@/data/mock.js'

const STEP_STYLES = {
  done: 'bg-green-soft text-green',
  current: 'bg-brand text-white',
  todo: 'border border-line bg-surface text-muted',
}

const FIELD_OPTIONS = Object.values(FIELD_LABELS)
const FIELD_BY_LABEL = Object.fromEntries(Object.entries(FIELD_LABELS).map(([key, label]) => [label, key]))

function Steps({ loaded }) {
  const steps = [
    { label: '1. Charger le fichier', state: loaded ? 'done' : 'current' },
    { label: '2. Associer les colonnes', state: loaded ? 'current' : 'todo' },
    { label: '3. Importer les contacts', state: 'todo' },
  ]
  return (
    <ol className="-mt-1 mb-section flex gap-2.5">
      {steps.map((step) => (
        <li
          key={step.label}
          aria-current={step.state === 'current' ? 'step' : undefined}
          className={cn('rounded-full px-3.5 py-2 text-body font-semibold', STEP_STYLES[step.state])}
        >
          {step.label}
        </li>
      ))}
    </ol>
  )
}

function DropZone({ busy, error, onFile, onBrowse }) {
  const [dragging, setDragging] = useState(false)

  const onDrop = (e) => {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files?.[0]
    if (file) onFile(file)
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={cn(
        'flex flex-col items-center gap-3 rounded-control border border-dashed px-6 py-12 text-center transition-colors',
        dragging ? 'border-brand bg-brand-soft' : 'border-line-strong/60 bg-surface-subtle',
      )}
    >
      <Upload size={28} strokeWidth={1.75} className="text-brand" aria-hidden />
      <div>
        <p className="text-heading font-semibold">{busy ? 'Analyse du fichier…' : 'Déposez votre fichier CSV ici'}</p>
        <p className="mt-1 text-caption text-muted">Export LinkedIn, Outlook, Gmail ou CSV libre · 10 Mo maximum</p>
      </div>
      <Button onClick={onBrowse} disabled={busy}>
        Choisir un fichier
      </Button>
      {error && (
        <p role="alert" className="max-w-md rounded-control bg-orange-soft px-3 py-2 text-caption text-orange-ink">
          {error}
        </p>
      )}
    </div>
  )
}

export default function Import() {
  const navigate = useNavigate()
  const fileInput = useRef(null)
  const previewRequest = useRef(0)

  const [draft, setDraft] = useState(null) // réponse de POST /api/imports
  const [mapping, setMapping] = useState({})
  const [summary, setSummary] = useState(null)
  const [listTag, setListTag] = useState('')
  const [consent, setConsent] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState(null)

  const browse = () => fileInput.current?.click()

  const loadFile = async (file) => {
    setError(null)
    setUploading(true)
    try {
      const result = await uploadImport(file)
      setDraft(result)
      setMapping(result.mapping)
      setSummary(result.summary)
      // L'attestation RGPD et le tag de liste valent pour un fichier : on les redemande pour le nouveau.
      setConsent(false)
      setListTag('')
    } catch (e) {
      setDraft(null)
      setError(e.message)
    } finally {
      setUploading(false)
    }
  }

  const onFileChosen = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (file) loadFile(file)
  }

  // Un champ ne peut être associé qu'à une colonne : l'ancienne colonne passe à « Ignorer ».
  const updateField = async (column, label) => {
    const field = FIELD_BY_LABEL[label]
    const next = Object.fromEntries(
      Object.entries(mapping).map(([col, f]) => [col, col === column ? field : f === field && field !== 'ignore' ? 'ignore' : f]),
    )
    setMapping(next)
    setError(null)
    const requestId = ++previewRequest.current
    try {
      const { summary: s } = await previewImport(draft.id, next)
      if (requestId === previewRequest.current) setSummary(s)
    } catch (e) {
      if (requestId === previewRequest.current) setError(e.message)
    }
  }

  const runImport = async () => {
    setImporting(true)
    setError(null)
    try {
      const result = await confirmImport(draft.id, { mapping, listTag: listTag.trim(), consent })
      navigate('/contacts', { state: { imported: { fileName: draft.fileName, ...result.summary } } })
    } catch (e) {
      setError(e.message)
      setImporting(false)
    }
  }

  const summaryRows = summary
    ? [
        ['Lignes lues', summary.rowsRead],
        ['Doublons fusionnés', summary.duplicates],
        ['Sans email (gardés)', summary.withoutEmail],
        ...(summary.ignored > 0 ? [['Lignes ignorées (aucun identifiant)', summary.ignored]] : []),
      ]
    : []

  return (
    <>
      <PageHeader
        title="Importer une liste de contacts"
        subtitle="Export LinkedIn, Outlook, Gmail ou CSV libre. Aucune donnée n'est achetée : l'IA travaille sur ce que contient votre fichier."
      />

      <Steps loaded={Boolean(draft)} />

      <input ref={fileInput} type="file" accept=".csv,text/csv" className="sr-only" tabIndex={-1} onChange={onFileChosen} />

      {!draft ? (
        <div className="grid grid-cols-[1.75fr_1fr] items-start gap-gutter">
          <Card>
            <DropZone busy={uploading} error={error} onFile={loadFile} onBrowse={browse} />
          </Card>
          <Card size="sm">
            <CardTitle>Récupérer vos relations LinkedIn</CardTitle>
            <p className="mt-1 text-caption text-muted">
              LinkedIn prépare une archive qui contient le fichier Connections.csv, en 24 heures environ. Le guide montre où
              la demander, captures à l'appui.
            </p>
            <p className="mt-3 text-caption text-orange-ink">
              <strong>Demandez-la dès maintenant</strong> : à partir de décembre 2026, l'export LinkedIn ne contient plus
              l'email, la société ni le poste de vos relations.
            </p>
            <Button asChild variant="secondary" className="mt-4 w-full">
              <Link to="/import/guide-linkedin">Voir le guide en 6 étapes</Link>
            </Button>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-[1.75fr_1fr] items-start gap-gutter">
          <Card>
            <div className="flex items-center gap-4 rounded-control border border-dashed border-line-strong/60 bg-surface-subtle p-4">
              <FileText size={26} strokeWidth={1.75} className="text-brand" aria-hidden />
              <div className="flex-1">
                <div className="text-body font-semibold">{draft.fileName}</div>
                <div className="text-caption text-muted">
                  {formatNumber(draft.rowCount)} lignes · {draft.columns.length} colonnes · format {draft.formatLabel} détecté
                </div>
              </div>
              <Button variant="secondary" className="font-medium" onClick={browse} disabled={uploading || importing}>
                {uploading ? 'Analyse…' : 'Changer de fichier'}
              </Button>
            </div>

            <CardTitle className="mt-section mb-3">Association des colonnes</CardTitle>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-line text-caption text-muted">
                  <th className="w-[130px] px-2 py-2.5 font-semibold">Colonne du fichier</th>
                  <th className="px-2 py-2.5 font-semibold">Exemple</th>
                  <th className="px-2 py-2.5 font-semibold">Champ Referow</th>
                  <th className="px-2 py-2.5 font-semibold">Lu par l'IA</th>
                </tr>
              </thead>
              <tbody>
                {draft.columns.map((col) => {
                  const field = mapping[col.column] ?? 'ignore'
                  return (
                    <tr key={col.column} className="border-b border-line">
                      <td className="px-2 py-2 font-mono text-micro">{col.column}</td>
                      <td className="max-w-[220px] truncate px-2 py-2 text-body text-muted" title={col.example}>
                        {col.example || '—'}
                      </td>
                      <td className="px-2 py-2">
                        <Select
                          value={FIELD_LABELS[field]}
                          onChange={(label) => updateField(col.column, label)}
                          options={FIELD_OPTIONS}
                          aria-label={`Champ Referow pour ${col.column}`}
                          className="w-[172px]"
                          disabled={importing}
                        />
                      </td>
                      <td className="px-2 py-2 text-caption text-muted">
                        {READ_BY_AI[field] ? `Oui : ${READ_BY_AI[field]}` : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Card>

          <div className="space-y-gutter">
            <Card size="sm">
              <CardTitle className="mb-3">Avant d'importer</CardTitle>
              <dl className="space-y-2 text-body">
                {summaryRows.map(([label, value]) => (
                  <div key={label} className="flex justify-between">
                    <dt>{label}</dt>
                    <dd className="font-semibold">{formatNumber(value)}</dd>
                  </div>
                ))}
                <div className="mt-3 flex justify-between border-t border-line pt-3">
                  <dt>Contacts uniques</dt>
                  <dd className="font-semibold">{formatNumber(summary.unique)}</dd>
                </div>
              </dl>
            </Card>

            <Card size="sm">
              <label className="text-heading font-semibold" htmlFor="list-tag">
                Tag commun à toute la liste
              </label>
              <p className="mt-1 mb-3 text-caption text-muted">Optionnel : d'où vient cette liste ?</p>
              <Input
                id="list-tag"
                value={listTag}
                maxLength={80}
                onChange={(e) => setListTag(e.target.value)}
                placeholder="Ex. : Réseau LinkedIn de Marc"
                disabled={importing}
              />
            </Card>

            <label className="flex items-start gap-2 px-1 text-caption text-ink/80">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 accent-brand"
                disabled={importing}
              />
              J'atteste disposer d'une base légale (RGPD) pour traiter ces contacts.
            </label>

            {error && (
              <p role="alert" className="rounded-control bg-orange-soft px-3 py-2 text-caption text-orange-ink">
                {error}
              </p>
            )}

            <Button size="lg" disabled={!consent || importing || uploading} onClick={runImport}>
              {importing ? 'Import en cours…' : `Importer ${formatNumber(summary.unique)} contacts`}
            </Button>
          </div>
        </div>
      )}
    </>
  )
}
