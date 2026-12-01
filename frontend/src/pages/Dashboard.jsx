import { Link, useNavigate } from 'react-router'
import { Button, Card, PageHeader } from '../components/ui.jsx'
import {
  aiSuggestion,
  currentUser,
  dashboardStats as s,
  formatNumber,
  functionBreakdown,
  recentActivity,
} from '../data/mock.js'

function StatCard({ label, children }) {
  return (
    <Card className="p-5">
      <div className="text-sm text-ink/80">{label}</div>
      {children}
    </Card>
  )
}

function StatValue({ className = '', children }) {
  return <div className={`mt-3 font-display text-[32px] leading-none font-semibold ${className}`}>{children}</div>
}

export default function Dashboard() {
  const navigate = useNavigate()
  const max = Math.max(...functionBreakdown.map((f) => f.count))

  return (
    <>
      <PageHeader
        title={`Bonjour ${currentUser.firstName}`}
        subtitle={`Votre carnet d'adresses en un coup d'œil. Dernier import : ${s.lastImport}.`}
        action={<Button onClick={() => navigate('/import')}>Importer une liste</Button>}
      />

      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Contacts uniques">
          <StatValue>{formatNumber(s.uniqueContacts)}</StatValue>
          <p className="mt-4 text-[13px] text-muted">
            {formatNumber(s.importedRows)} lignes importées, {s.mergedDuplicates} doublons fusionnés
          </p>
        </StatCard>

        <StatCard label="Tagués par l'IA">
          <StatValue>{s.taggedPercent} %</StatValue>
          <div className="mt-4 h-1.5 rounded-full bg-neutral-soft">
            <div className="h-full rounded-full bg-brand" style={{ width: `${s.taggedPercent}%` }} />
          </div>
          <p className="mt-2 text-[13px] text-muted">
            {formatNumber(s.taggedCount)} contacts en {s.taggingDuration}
          </p>
        </StatCard>

        <StatCard label="Tags à vérifier">
          <StatValue className="text-orange">{s.toReview}</StatValue>
          <Link to="/tagging" className="mt-4 inline-block text-[13px] font-medium text-brand underline">
            Revoir les tags incertains
          </Link>
        </StatCard>

        <StatCard label="Micro-communautés">
          <StatValue>{s.communities}</StatValue>
          <p className="mt-4 text-[13px] text-muted">{s.communitiesSent} envoyées vers lemlist</p>
        </StatCard>
      </div>

      <div className="mt-6 grid grid-cols-[1.5fr_1fr] gap-4">
        <Card className="p-6">
          <div className="mb-5 flex items-baseline justify-between">
            <h2 className="text-[17px] font-semibold">Répartition par fonction</h2>
            <span className="text-[13px] text-muted">Tag « Fonction » proposé par l'IA</span>
          </div>
          <ul className="space-y-3">
            {functionBreakdown.map((f) => (
              <li key={f.label} className="flex items-center gap-4 text-sm">
                <span className="w-36 shrink-0">{f.label}</span>
                <div className="h-2.5 flex-1 rounded-full bg-neutral-soft">
                  <div
                    className={`h-full rounded-full ${f.unknown ? 'bg-neutral-bar' : 'bg-brand'}`}
                    style={{ width: `${(f.count / max) * 100}%` }}
                  />
                </div>
                <span className="w-12 text-right font-semibold">{f.count}</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-6">
          <h2 className="mb-4 text-[17px] font-semibold">Activité récente</h2>
          <ul className="divide-y divide-line">
            {recentActivity.map((a) => (
              <li key={a.title} className="py-3 first:pt-0">
                <div className="text-sm font-semibold">{a.title}</div>
                <div className="mt-0.5 text-[13px] text-muted">{a.meta}</div>
              </li>
            ))}
          </ul>
          <div className="mt-3 rounded-lg bg-brand-soft p-4 text-brand-ink">
            <div className="text-sm font-semibold">Suggestion de l'IA</div>
            <p className="mt-1.5 text-sm">{aiSuggestion.text}</p>
            <Link to="/communautes" className="mt-1 inline-block text-sm font-semibold underline">
              Créer la communauté
            </Link>
          </div>
        </Card>
      </div>
    </>
  )
}
