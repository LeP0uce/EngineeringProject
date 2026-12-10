import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Callout, PageHeader, Tag } from '@/components/kit.jsx'
import { cn } from '@/lib/utils'
import { aiSuggestion, communities, LEVEL_TAGS, levelCounts } from '@/data/mock.js'

function Rule({ label, operator, children }) {
  return (
    <div className="flex items-center gap-3 rounded-control border border-line/70 bg-surface-subtle px-3.5 py-3 text-body">
      <span className="w-[76px] shrink-0 text-ink/70">{label}</span>
      <span className="text-ink/70">{operator}</span>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}

export default function Communities() {
  const [name, setName] = useState('DSI Banque & Assurance')
  const [levels, setLevels] = useState(['Décideur'])

  const toggleLevel = (level) =>
    setLevels((ls) => (ls.includes(level) ? ls.filter((l) => l !== level) : [...ls, level]))

  // Simulation : le vrai comptage viendra du back
  const count = levels.reduce((sum, l) => sum + levelCounts[l], 0)
  const others = Math.max(count - 3, 0)

  return (
    <>
      <PageHeader
        title="Micro-communautés"
        subtitle="Combinez des tags pour former un groupe de contacts à réactiver ensemble."
      />

      <div className="grid grid-cols-[1.45fr_1fr] items-start gap-gutter">
        <Card>
          <label htmlFor="community-name" className="mb-2 block text-caption font-semibold">
            Nom de la communauté
          </label>
          <Input
            id="community-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="text-lead font-semibold"
          />

          <h2 className="mt-5 mb-2 text-caption font-semibold">Règles (toutes doivent être vraies)</h2>
          <div className="space-y-2.5">
            <Rule label="Fonction" operator="est">
              <Tag type="fonction" className="text-caption">
                IT / DSI
              </Tag>
            </Rule>
            <Rule label="Secteur" operator="est">
              <Tag type="secteur" className="text-caption">
                Banque &amp; finance
              </Tag>
              <span className="text-ink/70">ou</span>
              <Tag type="secteur" className="text-caption">
                Assurance
              </Tag>
            </Rule>
            <Rule label="Niveau" operator="parmi">
              {LEVEL_TAGS.map((level) => {
                const active = levels.includes(level)
                return (
                  <button
                    key={level}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleLevel(level)}
                    className={cn(
                      'cursor-pointer rounded-full px-3 py-1.5 text-caption transition-colors',
                      active
                        ? 'border border-orange bg-orange-soft font-semibold text-orange'
                        : 'border border-dashed border-line-strong bg-surface text-ink/70 hover:border-orange',
                    )}
                  >
                    {level}
                  </button>
                )
              })}
            </Rule>
            <Rule label="Email" operator="est">
              <Tag type="email" className="text-caption">
                Email pro
              </Tag>
            </Rule>
          </div>

          <button
            type="button"
            className="mt-2.5 h-control cursor-pointer rounded-control border border-dashed border-line-strong px-3.5 text-body text-ink/80 hover:bg-neutral-soft"
          >
            + Ajouter une règle
          </button>

          <Callout className="mt-4 rounded-control p-4">
            <div className="font-display text-figure font-bold">{count} contacts</div>
            <p className="text-caption">
              {count > 0 ? `Camille Laurent, Thomas Nguyen, Marion Chevalier et ${others} autres` : 'Aucun contact'}
            </p>
            <div className="mt-4 flex gap-2">
              <Button variant="outline">Enregistrer</Button>
              <Button asChild>
                <Link to="/integrations">Envoyer vers un outil</Link>
              </Button>
            </div>
          </Callout>
        </Card>

        <div className="space-y-gutter">
          <Card size="none" className="px-card py-5">
            <CardTitle className="mb-2">Mes communautés</CardTitle>
            <ul className="divide-y divide-line border-b border-line">
              {communities.map((c) => (
                <li key={c.name} className="flex items-center justify-between py-2.5">
                  <div className="leading-tight">
                    <div className="text-body font-semibold">{c.name}</div>
                    <div className="text-micro text-muted">{c.status}</div>
                  </div>
                  <span className="text-body font-semibold">{c.count}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Callout tone="orange">
            <h2 className="text-lead font-semibold text-orange-ink">Suggestion de l'IA</h2>
            <p className="mt-1.5 text-caption">{aiSuggestion.shortText}</p>
            <Button
              variant="warning"
              size="sm"
              className="mt-3"
              onClick={() => {
                setName('Directeurs financiers Industrie')
                setLevels(['Décideur'])
              }}
            >
              Créer cette communauté
            </Button>
          </Callout>
        </div>
      </div>
    </>
  )
}
