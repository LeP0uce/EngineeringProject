import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Callout, PageHeader } from '@/components/kit.jsx'
import {
  aiSuggestion,
  currentUser,
  dashboardStats as s,
  formatNumber,
  functionBreakdown,
  recentActivity,
} from '@/data/mock.js'

function StatCard({ label, value, valueClassName = '', children }) {
  return (
    <Card size="sm">
      <div className="text-body text-ink/80">{label}</div>
      <div className={`mt-3 font-display text-stat font-semibold ${valueClassName}`}>{value}</div>
      <div className="mt-4">{children}</div>
    </Card>
  )
}

export default function Dashboard() {
  const max = Math.max(...functionBreakdown.map((f) => f.count))

  return (
    <>
      <PageHeader
        title={`Bonjour ${currentUser.firstName}`}
        subtitle={`Votre carnet d'adresses en un coup d'œil. Dernier import : ${s.lastImport}.`}
        action={
          <Button asChild>
            <Link to="/import">Importer une liste</Link>
          </Button>
        }
      />

      <div className="grid grid-cols-4 gap-gutter">
        <StatCard label="Contacts uniques" value={formatNumber(s.uniqueContacts)}>
          <p className="text-caption text-muted">
            {formatNumber(s.importedRows)} lignes importées, {s.mergedDuplicates} doublons fusionnés
          </p>
        </StatCard>

        <StatCard label="Tagués par l'IA" value={`${s.taggedPercent} %`}>
          <div className="h-1.5 rounded-full bg-neutral-soft">
            <div className="h-full rounded-full bg-brand" style={{ width: `${s.taggedPercent}%` }} />
          </div>
          <p className="mt-2 text-caption text-muted">
            {formatNumber(s.taggedCount)} contacts en {s.taggingDuration}
          </p>
        </StatCard>

        <StatCard label="Tags à vérifier" value={s.toReview} valueClassName="text-orange">
          <Button asChild variant="link" className="text-caption">
            <Link to="/tagging">Revoir les tags incertains</Link>
          </Button>
        </StatCard>

        <StatCard label="Micro-communautés" value={s.communities}>
          <p className="text-caption text-muted">{s.communitiesSent} envoyées vers lemlist</p>
        </StatCard>
      </div>

      <div className="mt-section grid grid-cols-[1.5fr_1fr] gap-gutter">
        <Card>
          <CardHeader className="mb-5">
            <CardTitle>Répartition par fonction</CardTitle>
            <CardDescription>Tag « Fonction » proposé par l'IA</CardDescription>
          </CardHeader>
          <ul className="space-y-3">
            {functionBreakdown.map((f) => (
              <li key={f.label} className="flex items-center gap-4 text-body">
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

        <Card>
          <CardTitle className="mb-4">Activité récente</CardTitle>
          <ul className="divide-y divide-line">
            {recentActivity.map((a) => (
              <li key={a.title} className="py-3 first:pt-0">
                <div className="text-body font-semibold">{a.title}</div>
                <div className="mt-0.5 text-caption text-muted">{a.meta}</div>
              </li>
            ))}
          </ul>
          <Callout className="mt-3">
            <div className="text-body font-semibold">Suggestion de l'IA</div>
            <p className="mt-1.5 text-body">{aiSuggestion.text}</p>
            <Link to="/communautes" className="mt-1 inline-block text-body font-semibold underline">
              Créer la communauté
            </Link>
          </Callout>
        </Card>
      </div>
    </>
  )
}
