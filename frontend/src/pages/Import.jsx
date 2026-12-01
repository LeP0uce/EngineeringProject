import { useState } from 'react'
import { useNavigate } from 'react-router'
import { FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { PageHeader, Select } from '@/components/kit.jsx'
import { cn } from '@/lib/utils'
import { columnMapping, formatNumber, importFile, importSummary, REFEROW_FIELDS } from '@/data/mock.js'

const STEPS = [
  { label: '1. Fichier chargé', state: 'done' },
  { label: '2. Associer les colonnes', state: 'current' },
  { label: '3. Lancer le tagging IA', state: 'todo' },
]

const STEP_STYLES = {
  done: 'bg-green-soft text-green',
  current: 'bg-brand text-white',
  todo: 'border border-line bg-surface text-muted',
}

export default function Import() {
  const navigate = useNavigate()
  const [mapping, setMapping] = useState(columnMapping)
  const [tags, setTags] = useState(['Réseau LinkedIn de Marc'])
  const [newTag, setNewTag] = useState('')
  const [consent, setConsent] = useState(true)

  const updateField = (column, field) =>
    setMapping((rows) => rows.map((r) => (r.column === column ? { ...r, field } : r)))

  const addTag = (e) => {
    if (e.key !== 'Enter' || !newTag.trim()) return
    setTags((t) => [...t, newTag.trim()])
    setNewTag('')
  }

  const summaryRows = [
    ['Lignes lues', importSummary.rowsRead],
    ['Doublons fusionnés (même email)', importSummary.duplicates],
    ['Sans email (gardés, tag « à qualifier »)', importSummary.withoutEmail],
  ]

  return (
    <>
      <PageHeader
        title="Importer une liste de contacts"
        subtitle="Export LinkedIn, Outlook, Gmail ou CSV libre. Aucune donnée n'est achetée : l'IA travaille sur ce que contient votre fichier."
      />

      <ol className="-mt-1 mb-section flex gap-2.5">
        {STEPS.map((step) => (
          <li key={step.label} className={cn('rounded-full px-3.5 py-2 text-body font-semibold', STEP_STYLES[step.state])}>
            {step.label}
          </li>
        ))}
      </ol>

      <div className="grid grid-cols-[1.75fr_1fr] items-start gap-gutter">
        <Card>
          <div className="flex items-center gap-4 rounded-control border border-dashed border-line-strong/60 bg-surface-subtle p-4">
            <FileText size={26} strokeWidth={1.75} className="text-brand" />
            <div className="flex-1">
              <div className="text-body font-semibold">{importFile.name}</div>
              <div className="text-caption text-muted">
                {formatNumber(importFile.rows)} lignes · {importFile.columns} colonnes · format {importFile.format} détecté
              </div>
            </div>
            <Button variant="secondary" className="font-medium">
              Changer de fichier
            </Button>
          </div>

          <CardTitle className="mt-section mb-3">Association des colonnes</CardTitle>
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-line text-caption text-muted">
                <th className="w-[110px] px-2 py-2.5 font-semibold">Colonne du fichier</th>
                <th className="px-2 py-2.5 font-semibold">Exemple</th>
                <th className="px-2 py-2.5 font-semibold">Champ Referow</th>
                <th className="px-2 py-2.5 font-semibold">Lu par l'IA</th>
              </tr>
            </thead>
            <tbody>
              {mapping.map((row) => (
                <tr key={row.column} className="border-b border-line">
                  <td className="px-2 py-2 font-mono text-micro">{row.column}</td>
                  <td className="px-2 py-2 text-body text-muted">{row.example}</td>
                  <td className="px-2 py-2">
                    <Select
                      value={row.field}
                      onChange={(v) => updateField(row.column, v)}
                      options={REFEROW_FIELDS}
                      aria-label={`Champ Referow pour ${row.column}`}
                      className="w-[132px]"
                    />
                  </td>
                  <td className="px-2 py-2 text-caption text-muted">{row.ai}</td>
                </tr>
              ))}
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
                <dd className="font-semibold">{formatNumber(importSummary.unique)}</dd>
              </div>
            </dl>
          </Card>

          <Card size="sm">
            <CardTitle>Tag commun à toute la liste</CardTitle>
            <p className="mt-1 text-caption text-muted">Optionnel : d'où vient cette liste ?</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {tags.map((t) => (
                <span key={t} className="rounded-full bg-neutral-soft px-3 py-1.5 text-caption">
                  {t}
                </span>
              ))}
            </div>
            <label className="mt-3 mb-2 block text-caption font-semibold" htmlFor="new-tag">
              Ajouter un tag
            </label>
            <Input
              id="new-tag"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              onKeyDown={addTag}
              placeholder="Ex. : Salon VivaTech 2026"
            />
          </Card>

          <label className="flex items-start gap-2 px-1 text-caption text-ink/80">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 accent-brand"
            />
            J'atteste disposer d'une base légale (RGPD) pour traiter ces contacts.
          </label>

          <Button size="lg" disabled={!consent} onClick={() => navigate('/tagging')}>
            Importer et lancer le tagging IA
          </Button>
        </div>
      </div>
    </>
  )
}
