import { useState } from 'react'
import { useNavigate } from 'react-router'
import { Button, Card, PageHeader, Tag } from '../components/ui.jsx'
import { aiSuggestion, communities, LEVEL_TAGS, levelCounts } from '../data/mock.js'

function Rule({ label, operator, children }) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-line/70 bg-[#f7f8fa] px-3.5 py-3 text-sm">
      <span className="w-[76px] shrink-0 text-ink/70">{label}</span>
      <span className="text-ink/70">{operator}</span>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  )
}

export default function Communities() {
  const navigate = useNavigate()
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

      <div className="grid grid-cols-[1.45fr_1fr] items-start gap-4">
        <Card className="p-6">
          <label htmlFor="community-name" className="text-[13px] font-semibold">
            Nom de la communauté
          </label>
          <input
            id="community-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-2 w-full rounded-lg border border-line px-3.5 py-2.5 text-[15px] font-semibold outline-none focus:border-brand"
          />

          <h2 className="mt-5 mb-2 text-[13px] font-semibold">Règles (toutes doivent être vraies)</h2>
          <div className="space-y-2.5">
            <Rule label="Fonction" operator="est">
              <Tag type="fonction" className="text-[13px]">
                IT / DSI
              </Tag>
            </Rule>
            <Rule label="Secteur" operator="est">
              <Tag type="secteur" className="text-[13px]">
                Banque &amp; finance
              </Tag>
              <span className="text-ink/70">ou</span>
              <Tag type="secteur" className="text-[13px]">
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
                    onClick={() => toggleLevel(level)}
                    className={`cursor-pointer rounded-full px-3 py-1.5 text-[13px] transition-colors ${
                      active
                        ? 'border border-orange bg-orange-soft font-semibold text-orange'
                        : 'border border-dashed border-slate-400 bg-white text-ink/70 hover:border-orange'
                    }`}
                  >
                    {level}
                  </button>
                )
              })}
            </Rule>
            <Rule label="Email" operator="est">
              <Tag type="email" className="text-[13px]">
                Email pro
              </Tag>
            </Rule>
          </div>

          <button
            type="button"
            className="mt-2.5 cursor-pointer rounded-lg border border-dashed border-slate-400 px-3.5 py-2.5 text-sm text-ink/80 hover:bg-neutral-soft"
          >
            + Ajouter une règle
          </button>

          <div className="mt-4 rounded-lg bg-brand-soft p-4">
            <div className="font-display text-[26px] font-bold text-brand-ink">{count} contacts</div>
            <p className="text-[13px] text-brand-ink">
              {count > 0 ? `Camille Laurent, Thomas Nguyen, Marion Chevalier et ${others} autres` : 'Aucun contact'}
            </p>
            <div className="mt-4 flex gap-2">
              <Button variant="outline" className="py-2.5">
                Enregistrer
              </Button>
              <Button className="py-2.5" onClick={() => navigate('/integrations')}>
                Envoyer vers un outil
              </Button>
            </div>
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="px-6 py-5">
            <h2 className="mb-2 text-[17px] font-semibold">Mes communautés</h2>
            <ul className="divide-y divide-line border-b border-line">
              {communities.map((c) => (
                <li key={c.name} className="flex items-center justify-between py-2.5">
                  <div className="leading-tight">
                    <div className="text-sm font-semibold">{c.name}</div>
                    <div className="text-xs text-muted">{c.status}</div>
                  </div>
                  <span className="text-sm font-semibold">{c.count}</span>
                </li>
              ))}
            </ul>
          </Card>

          <div className="rounded-xl bg-orange-soft p-5">
            <h2 className="text-[15px] font-semibold text-orange-ink">Suggestion de l'IA</h2>
            <p className="mt-1.5 text-[13px] text-orange">{aiSuggestion.shortText}</p>
            <button
              type="button"
              onClick={() => {
                setName('Directeurs financiers Industrie')
                setLevels(['Décideur'])
              }}
              className="mt-3 cursor-pointer rounded-lg border border-orange bg-white px-3.5 py-2.5 text-[13px] font-semibold text-orange-ink hover:bg-orange-soft"
            >
              Créer cette communauté
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
