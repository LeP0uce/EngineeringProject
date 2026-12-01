import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Card, PageHeader, Tag } from '../components/ui.jsx'
import { contacts, dashboardStats, formatNumber, FUNCTION_FILTERS } from '../data/mock.js'

const LEGEND = [
  { label: 'Fonction', type: 'fonction' },
  { label: 'Secteur', type: 'secteur' },
  { label: 'Niveau', type: 'niveau' },
  { label: "Type d'email", type: 'email' },
  { label: 'Incertain, à vérifier', type: 'uncertain' },
]

export default function Contacts() {
  const navigate = useNavigate()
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
        action={<Button onClick={() => navigate('/communautes')}>Créer une communauté avec ce filtre</Button>}
      />

      <div className="-mt-2 mb-5 flex items-center gap-2.5">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Rechercher un nom, une société, un tag…"
          className="flex-1 rounded-lg border border-line bg-white px-3.5 py-2.5 text-sm outline-none focus:border-brand"
        />
        {FUNCTION_FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`cursor-pointer rounded-full border px-4 py-2.5 text-sm font-medium transition-colors ${
              filter === f ? 'border-brand bg-brand text-white' : 'border-line bg-white text-ink hover:bg-neutral-soft'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <Card className="overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-line bg-[#fafbfc] text-[13px] text-ink/70">
              <th className="px-4 py-3 font-semibold">Contact</th>
              <th className="px-4 py-3 font-semibold">Société</th>
              <th className="px-4 py-3 font-semibold">Tags IA</th>
              <th className="px-4 py-3 font-semibold">Dernier échange</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((c) => (
              <tr key={c.name} className="border-b border-line last:border-0 hover:bg-[#fafbfc]">
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-semibold text-brand">
                      {c.initials}
                    </span>
                    <div className="leading-tight">
                      <div className="text-sm font-semibold">{c.name}</div>
                      <div className="text-[13px] text-muted">{c.title}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-2.5 text-sm">{c.company}</td>
                <td className="px-4 py-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {c.tags.map((t) => (
                      <Tag key={t.label} type={t.type}>
                        {t.label}
                      </Tag>
                    ))}
                  </div>
                </td>
                <td className="px-4 py-2.5 text-[13px] text-muted">{c.lastContact}</td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-sm text-muted">
                  Aucun contact ne correspond à cette recherche.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Card>

      <div className="mt-5 flex items-center gap-2 text-sm">
        <span className="mr-1 font-semibold">Légende :</span>
        {LEGEND.map((l) => (
          <Tag key={l.label} type={l.type} className="px-3 py-1 text-[13px]">
            {l.label}
          </Tag>
        ))}
      </div>
    </>
  )
}
