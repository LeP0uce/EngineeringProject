import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { PageHeader, Tag } from '@/components/kit.jsx'
import { cn } from '@/lib/utils'
import { contacts, dashboardStats, formatNumber, FUNCTION_FILTERS } from '@/data/mock.js'

const LEGEND = [
  { label: 'Fonction', type: 'fonction' },
  { label: 'Secteur', type: 'secteur' },
  { label: 'Niveau', type: 'niveau' },
  { label: "Type d'email", type: 'email' },
  { label: 'Incertain, à vérifier', type: 'uncertain' },
]

export default function Contacts() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('Toutes')

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return contacts.filter((c) => {
      if (filter !== 'Toutes' && !c.tags.some((t) => t.type === 'fonction' && t.label === filter)) return false
      if (!q) return true
      const haystack = [c.name, c.title, c.company, ...c.tags.map((t) => t.label)].join(' ').toLowerCase()
      return haystack.includes(q)
    })
  }, [query, filter])

  return (
    <>
      <PageHeader
        title="Contacts"
        subtitle={`${formatNumber(dashboardStats.uniqueContacts)} contacts · tags proposés par l'IA, modifiables à tout moment`}
        action={
          <Button asChild>
            <Link to="/communautes">Créer une communauté avec ce filtre</Link>
          </Button>
        }
      />

      <div className="-mt-2 mb-5 flex items-center gap-2.5">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un nom, une société, un tag…"
          aria-label="Rechercher un contact"
          className="flex-1"
        />
        <div role="group" aria-label="Filtrer par fonction" className="flex gap-2.5">
          {FUNCTION_FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={cn(
                'h-control cursor-pointer rounded-full border px-4 text-body font-medium transition-colors',
                filter === f ? 'border-brand bg-brand text-white' : 'border-line bg-surface text-ink hover:bg-neutral-soft',
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <Card size="none" className="overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-line bg-surface-subtle text-caption text-ink/70">
              <th className="px-4 py-3 font-semibold">Contact</th>
              <th className="px-4 py-3 font-semibold">Société</th>
              <th className="px-4 py-3 font-semibold">Tags IA</th>
              <th className="px-4 py-3 font-semibold">Dernier échange</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((c) => (
              <tr key={c.name} className="border-b border-line last:border-0 hover:bg-surface-subtle">
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-micro font-semibold text-brand">
                      {c.initials}
                    </span>
                    <div className="leading-tight">
                      <div className="text-body font-semibold">{c.name}</div>
                      <div className="text-caption text-muted">{c.title}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-2.5 text-body">{c.company}</td>
                <td className="px-4 py-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {c.tags.map((t) => (
                      <Tag key={t.label} type={t.type}>
                        {t.label}
                      </Tag>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-2.5 text-caption text-muted">{c.lastContact}</td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-body text-muted">
                  Aucun contact ne correspond à cette recherche.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      <div className="mt-5 flex items-center gap-2 text-body">
        <span className="mr-1 font-semibold">Légende :</span>
        {LEGEND.map((l) => (
          <Tag key={l.label} type={l.type} className="px-3 py-1 text-caption">
            {l.label}
          </Tag>
        ))}
      </div>
    </>
  )
}
