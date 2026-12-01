import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Card, PageHeader, Select, Tag } from '../components/ui.jsx'
import {
  formatNumber,
  FUNCTION_TAGS,
  LEVEL_TAGS,
  reviewQueue,
  SECTOR_SUMMARY,
  taggingResult as r,
} from '../data/mock.js'

const TO_QUALIFY = 'À qualifier'

function optionsFor(field) {
  if (field === 'Niveau') return [...LEVEL_TAGS, TO_QUALIFY]
  if (field === 'Fonction') return [...FUNCTION_TAGS, TO_QUALIFY]
  return [TO_QUALIFY, ...LEVEL_TAGS]
}

function ReviewItem({ item, onValidate }) {
  const [value, setValue] = useState(item.value)
  return (
    <Card className="flex items-center gap-4 px-5 py-4">
      <div className="flex-1">
        <div className="text-sm font-semibold">{item.name}</div>
        <div className="mt-0.5 text-[13px] text-muted">{item.meta}</div>
        <div className="mt-1.5 flex items-center gap-2">
          <Tag type="uncertain" className="font-semibold">
            {item.field ? `${item.field} : ${item.value}` : item.value}
          </Tag>
          <span className="text-xs text-muted">
            confiance {item.confidence === null ? '—' : `${item.confidence} %`}
          </span>
        </div>
        <p className="mt-1.5 text-[13px] text-ink/80">{item.reason}</p>
      </div>
      <Select value={value} onChange={setValue} options={optionsFor(item.field)} />
      <Button className="px-4 py-2.5" onClick={() => onValidate(item.id, value)}>
        Valider
      </Button>
    </Card>
  )
}

export default function Tagging() {
  const navigate = useNavigate()
  const [queue, setQueue] = useState(reviewQueue)
  const [validated, setValidated] = useState(0)

  // TODO : envoyer la correction au back (POST /api/contacts/:id/tags)
  const validate = (id) => {
    setQueue((q) => q.filter((item) => item.id !== id))
    setValidated((n) => n + 1)
  }

  const pct = (n) => `${(n / r.total) * 100}%`
  const remaining = r.uncertain - validated

  return (
    <>
      <PageHeader
        title="Revue du tagging IA"
        subtitle="L'IA a tagué votre liste. Vérifiez les tags dont elle n'est pas sûre : chaque correction améliore les suivants."
      />

      <Card className="-mt-1 mb-5 px-6 py-5">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[17px] font-semibold">Résultat du tagging · {formatNumber(r.total)} contacts</h2>
          <span className="text-[13px] text-muted">Terminé en {r.duration}</span>
        </div>
        <div className="mt-3 flex h-2.5 overflow-hidden rounded-full">
          <div className="bg-brand" style={{ width: pct(r.confident) }} />
          <div className="bg-[#f0904f]" style={{ width: pct(r.uncertain) }} />
          <div className="bg-neutral-bar" style={{ width: pct(r.noInfo) }} />
        </div>
        <div className="mt-3 flex gap-6 text-sm">
          <Legend color="bg-brand" value={r.confident} label="tagués avec confiance" />
          <Legend color="bg-[#f0904f]" value={r.uncertain} label="incertains, à vérifier" />
          <Legend color="bg-neutral-bar" value={r.noInfo} label="sans information exploitable" />
        </div>
      </Card>

      <div className="grid grid-cols-[1.6fr_1fr] items-start gap-4">
        <div>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-[17px] font-semibold">À vérifier</h2>
            <span className="text-[13px] text-muted">{remaining} restants · trié par confiance croissante</span>
          </div>
          <div className="space-y-3">
            {queue.map((item) => (
              <ReviewItem key={item.id} item={item} onValidate={validate} />
            ))}
            {queue.length === 0 && (
              <Card className="px-5 py-8 text-center text-sm text-muted">
                Tous les tags affichés ont été vérifiés.
              </Card>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="text-[17px] font-semibold">Liste des tags</h2>
            <p className="mt-1 text-[13px] text-muted">L'IA choisit uniquement dans cette liste, définie avec le client.</p>

            <h3 className="mt-3 mb-1.5 text-[13px] font-semibold">Fonction</h3>
            <div className="flex flex-wrap gap-1.5">
              {FUNCTION_TAGS.map((t) => (
                <Tag key={t} type="fonction">
                  {t}
                </Tag>
              ))}
            </div>

            <h3 className="mt-3 mb-1.5 text-[13px] font-semibold">Niveau</h3>
            <div className="flex flex-wrap gap-1.5">
              {LEVEL_TAGS.map((t) => (
                <Tag key={t} type="niveau">
                  {t}
                </Tag>
              ))}
            </div>

            <h3 className="mt-3 text-[13px] font-semibold">Secteur</h3>
            <p className="mt-0.5 text-[13px] text-muted">{SECTOR_SUMMARY}</p>

            <Button variant="secondary" className="mt-4 py-2.5">
              Modifier la liste
            </Button>
          </Card>

          <div className="rounded-xl bg-brand-soft p-5 text-brand-ink">
            <h2 className="text-[15px] font-semibold">Comment l'IA décide</h2>
            <p className="mt-1.5 text-[13px]">
              Elle lit le poste, la société et le domaine de l'email. Aucune donnée externe n'est achetée ni
              récupérée. Sous 80 % de confiance, le tag part en vérification.
            </p>
          </div>

          <Button className="w-full py-3.5 text-[15px]" onClick={() => navigate('/communautes')}>
            Passer aux micro-communautés
          </Button>
        </div>
      </div>
    </>
  )
}

function Legend({ color, value, label }) {
  return (
    <span className="flex items-center gap-2">
      <span className={`h-2.5 w-2.5 rounded-full ${color}`} />
      <span className="font-semibold">{formatNumber(value)}</span>
      <span className="text-ink/80">{label}</span>
    </span>
  )
}
