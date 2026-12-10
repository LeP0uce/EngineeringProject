import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Callout, PageHeader, Tag } from '@/components/kit.jsx'
import { listContacts } from '@/lib/api.js'
import { formatNumber } from '@/data/mock.js'

const PAGE_SIZE = 50

// Famille d'affichage de chaque dimension de tag (voir TAG_STYLES dans kit.jsx).
const TAG_TYPE = { typeEmail: 'email', statut: 'uncertain', liste: 'liste' }

const LEGEND = [
  { label: "Type d'email", type: 'email' },
  { label: "Liste d'import", type: 'liste' },
  { label: 'À qualifier (ni poste ni société)', type: 'uncertain' },
]

const dateFormat = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

const fullName = (c) => [c.firstName, c.lastName].filter(Boolean).join(' ') || c.email || 'Sans nom'
const initials = (c) => ((c.firstName?.[0] ?? '') + (c.lastName?.[0] ?? '')).toUpperCase() || '?'

function useDebounced(value, delay) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

function ImportedBanner({ imported }) {
  return (
    <Callout className="-mt-2 mb-5 text-body" role="status">
      <strong>{imported.fileName}</strong> importé : {formatNumber(imported.unique)} contacts uniques (
      {formatNumber(imported.created)} nouveaux, {formatNumber(imported.updated)} mis à jour),{' '}
      {formatNumber(imported.duplicates)} doublons fusionnés.
    </Callout>
  )
}

export default function Contacts() {
  const location = useLocation()
  const imported = location.state?.imported

  const [query, setQuery] = useState('')
  const search = useDebounced(query.trim(), 300)
  const [page, setPage] = useState(1)
  // Chaque réponse est rangée avec la requête qui l'a produite : tant qu'elles diffèrent, la page charge.
  const requestKey = `${search}|${page}`
  const [response, setResponse] = useState({ key: null, data: null, error: null })

  useEffect(() => {
    let stale = false
    listContacts({ search, page, pageSize: PAGE_SIZE })
      .then((result) => !stale && setResponse({ key: requestKey, data: result, error: null }))
      .catch((e) => !stale && setResponse((r) => ({ key: requestKey, data: r.data, error: e.message })))
    return () => {
      stale = true
    }
  }, [search, page, requestKey])

  const { data, error } = response
  const loading = response.key !== requestKey

  const onSearch = (e) => {
    setQuery(e.target.value)
    setPage(1)
  }

  const total = data?.total ?? 0
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const first = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const last = Math.min(page * PAGE_SIZE, total)
  const emptyBase = !loading && !error && total === 0 && !search

  return (
    <>
      <PageHeader
        title="Contacts"
        subtitle={data && !search ? `${formatNumber(total)} contacts dans votre carnet` : 'Votre carnet de contacts'}
        action={
          <Button asChild>
            <Link to="/communautes">Créer une communauté avec ce filtre</Link>
          </Button>
        }
      />

      {imported && <ImportedBanner imported={imported} />}

      <div className="-mt-2 mb-5">
        <Input
          value={query}
          onChange={onSearch}
          placeholder="Rechercher un nom, une société, un email…"
          aria-label="Rechercher un contact"
        />
      </div>

      {error && (
        <p role="alert" className="mb-5 rounded-control bg-orange-soft px-4 py-3 text-body text-orange-ink">
          {error}
        </p>
      )}

      {emptyBase ? (
        <Card className="py-12 text-center">
          <p className="text-heading font-semibold">Aucun contact pour l'instant</p>
          <p className="mt-1 text-body text-muted">Importez un export LinkedIn, Outlook ou Gmail pour remplir votre carnet.</p>
          <Button asChild className="mt-5">
            <Link to="/import">Importer des contacts</Link>
          </Button>
        </Card>
      ) : (
        <Card size="none" className="overflow-hidden" aria-busy={loading}>
          <table className={loading ? 'w-full text-left opacity-60 transition-opacity' : 'w-full text-left'}>
            <thead>
              <tr className="border-b border-line bg-surface-subtle text-caption text-ink/70">
                <th className="px-4 py-3 font-semibold">Contact</th>
                <th className="px-4 py-3 font-semibold">Société</th>
                <th className="px-4 py-3 font-semibold">Tags</th>
                <th className="px-4 py-3 font-semibold">Connecté le</th>
              </tr>
            </thead>
            <tbody>
              {data?.items.map((c) => (
                <tr key={c.id} className="border-b border-line last:border-0 hover:bg-surface-subtle">
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-micro font-semibold text-brand">
                        {initials(c)}
                      </span>
                      <div className="min-w-0 leading-tight">
                        <div className="flex items-center gap-1.5 text-body font-semibold">
                          {fullName(c)}
                          {c.linkedinUrl && (
                            <a
                              href={c.linkedinUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-muted hover:text-brand"
                              aria-label={`Profil LinkedIn de ${fullName(c)} (nouvel onglet)`}
                            >
                              <ExternalLink size={13} aria-hidden />
                            </a>
                          )}
                        </div>
                        <div className="truncate text-caption text-muted">{c.jobTitle || c.email || '—'}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-body">{c.company || '—'}</td>
                  <td className="px-4 py-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {c.tags.map((t) => (
                        <Tag key={`${t.dimension}|${t.value}`} type={TAG_TYPE[t.dimension] ?? 'email'}>
                          {t.value}
                        </Tag>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-2.5 text-caption text-muted">
                    {c.connectedOn ? dateFormat.format(new Date(c.connectedOn)) : '—'}
                  </td>
                </tr>
              ))}
              {data && data.items.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-body text-muted">
                    Aucun contact ne correspond à « {search} ».
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>
      )}

      {total > 0 && (
        <nav aria-label="Pagination" className="mt-4 flex items-center justify-between text-body">
          <span className="text-muted" aria-live="polite">
            {formatNumber(first)}–{formatNumber(last)} sur {formatNumber(total)}
          </span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
              Précédent
            </Button>
            <span className="px-1 text-caption text-muted">
              Page {page} sur {formatNumber(pageCount)}
            </span>
            <Button variant="secondary" size="sm" disabled={page >= pageCount || loading} onClick={() => setPage((p) => p + 1)}>
              Suivant
            </Button>
          </div>
        </nav>
      )}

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
