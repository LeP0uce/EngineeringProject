import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Callout, PageHeader, Select, Tag } from '@/components/kit.jsx'
import {
  formatNumber,
  FUNCTION_TAGS,
  LEVEL_TAGS,
  reviewQueue,
  SECTOR_SUMMARY,
  taggingResult as r,
} from '@/data/mock.js'

const TO_QUALIFY = 'À qualifier'

function optionsFor(field) {
  if (field === 'Niveau') return [...LEVEL_TAGS, TO_QUALIFY]
  if (field === 'Fonction') return [...FUNCTION_TAGS, TO_QUALIFY]
  return [TO_QUALIFY, ...LEVEL_TAGS]
}

function ReviewItem({ item, onValidate }) {
  const [value, setValue] = useState(item.value)
  return (
    <Card size="none" className="flex items-center gap-4 px-card-sm py-4">
      <div className="flex-1">
        <div className="text-body font-semibold">{item.name}</div>
        <div className="mt-0.5 text-caption text-muted">{item.meta}</div>
        <div className="mt-1.5 flex items-center gap-2">
          <Tag type="uncertain" className="font-semibold">
            {item.field ? `${item.field} : ${item.value}` : item.value}
          </Tag>
          <span className="text-micro text-muted">
            confiance {item.confidence === null ? '—' : `${item.confidence} %`}
          </span>
        </div>
        <p className="mt-1.5 text-caption text-ink/80">{item.reason}</p>
      </div>
      <Select value={value} onChange={setValue} options={optionsFor(item.field)} aria-label={`Tag pour ${item.name}`} />
      <Button className="px-4" onClick={() => onValidate(item.id, value)}>
        Valider
      </Button>
    </Card>
  )
}

function Legend({ color, value, label }) {
  return (
    <span className="flex items-center gap-2">
      <span className={`size-2.5 rounded-full ${color}`} />
      <span className="font-semibold">{formatNumber(value)}</span>
      <span className="text-ink/80">{label}</span>
    </span>
  )
}

export default function Tagging() {
  const [queue, setQueue] = useState(reviewQueue)
  const [validated, setValidated] = useState(0)

  // TODO : envoyer la correction au back (POST /api/contacts/:id/tags)
  const validate = (id) => {
    setQueue((q) => q.filter((item) => item.id !== id))
    setValidated((n) => n + 1)
  }

  const pct = (n) => `${(n / r.total) * 100}%`

  return (
    <>
      <PageHeader
        title="Revue du tagging IA"
        subtitle="L'IA a tagué votre liste. Vérifiez les tags dont elle n'est pas sûre : chaque correction améliore les suivants."
      />

      <Card size="none" className="-mt-1 mb-5 px-card py-5">
        <CardHeader>
          <CardTitle>Résultat du tagging · {formatNumber(r.total)} contacts</CardTitle>
          <CardDescription>Terminé en {r.duration}</CardDescription>
        </CardHeader>
        <div className="mt-3 flex h-2.5 overflow-hidden rounded-full">
          <div className="bg-brand" style={{ width: pct(r.confident) }} />
          <div className="bg-orange-bar" style={{ width: pct(r.uncertain) }} />
          <div className="bg-neutral-bar" style={{ width: pct(r.noInfo) }} />
        </div>
        <div className="mt-3 flex gap-6 text-body">
          <Legend color="bg-brand" value={r.confident} label="tagués avec confiance" />
          <Legend color="bg-orange-bar" value={r.uncertain} label="incertains, à vérifier" />
          <Legend color="bg-neutral-bar" value={r.noInfo} label="sans information exploitable" />
        </div>
      </Card>

      <div className="grid grid-cols-[1.6fr_1fr] items-start gap-gutter">
        <section>
          <CardHeader className="mb-3">
            <CardTitle>À vérifier</CardTitle>
            <CardDescription>{r.uncertain - validated} restants · trié par confiance croissante</CardDescription>
          </CardHeader>
          <div className="space-y-3">
            {queue.map((item) => (
              <ReviewItem key={item.id} item={item} onValidate={validate} />
            ))}
            {queue.length === 0 && (
              <Card className="text-center text-body text-muted">Tous les tags affichés ont été vérifiés.</Card>
            )}
          </div>
        </section>

        <div className="space-y-gutter">
          <Card size="sm">
            <CardTitle>Liste des tags</CardTitle>
            <CardDescription className="mt-1">L'IA choisit uniquement dans cette liste, définie avec le client.</CardDescription>

            <h3 className="mt-3 mb-1.5 text-caption font-semibold">Fonction</h3>
            <div className="flex flex-wrap gap-1.5">
              {FUNCTION_TAGS.map((t) => (
                <Tag key={t} type="fonction">
                  {t}
                </Tag>
              ))}
            </div>

            <h3 className="mt-3 mb-1.5 text-caption font-semibold">Niveau</h3>
            <div className="flex flex-wrap gap-1.5">
              {LEVEL_TAGS.map((t) => (
                <Tag key={t} type="niveau">
                  {t}
                </Tag>
              ))}
            </div>

            <h3 className="mt-3 text-caption font-semibold">Secteur</h3>
            <p className="mt-0.5 text-caption text-muted">{SECTOR_SUMMARY}</p>

            <Button variant="secondary" className="mt-4">
              Modifier la liste
            </Button>
          </Card>

          <Callout>
            <h2 className="text-lead font-semibold">Comment l'IA décide</h2>
            <p className="mt-1.5 text-caption">
              Elle lit le poste, la société et le domaine de l'email. Aucune donnée externe n'est achetée ni
              récupérée. Sous 80 % de confiance, le tag part en vérification.
            </p>
          </Callout>

          <Button asChild size="lg">
            <Link to="/communautes">Passer aux micro-communautés</Link>
          </Button>
        </div>
      </div>
    </>
  )
}
