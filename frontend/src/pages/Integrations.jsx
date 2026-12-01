import { useState } from 'react'
import { Button, Card, PageHeader, Select } from '../components/ui.jsx'
import { apiCalls, apiKey, communities, destinations, integrations, personalisationVariables } from '../data/mock.js'

const communityOptions = communities.map((c) => `${c.name} · ${c.count} contacts`)
const maskedKey = `${apiKey.slice(0, 8)}${'•'.repeat(12)}${apiKey.slice(-4)}`

function IntegrationCard({ letter, name, description, connected }) {
  return (
    <Card className="p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-neutral-soft text-sm font-semibold text-ink/70">
          {letter}
        </span>
        <span className="text-[15px] leading-tight font-semibold">{name}</span>
      </div>
      <p className="mt-3 text-[13px] text-muted">{description}</p>
      <span
        className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${
          connected ? 'bg-green-soft text-green' : 'bg-neutral-soft text-ink/70'
        }`}
      >
        {connected ? 'Connecté' : 'Non connecté'}
      </span>
    </Card>
  )
}

export default function Integrations() {
  const [community, setCommunity] = useState(communityOptions[0])
  const [destination, setDestination] = useState(destinations[0])
  const [copied, setCopied] = useState(false)

  const selectedCount = communities[communityOptions.indexOf(community)].count

  const copyKey = async () => {
    await navigator.clipboard.writeText(apiKey)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <>
      <PageHeader
        title="Intégrations & API"
        subtitle="Referow n'envoie pas de messages : il transmet vos communautés aux outils qui le font."
      />

      <div className="grid grid-cols-4 gap-4">
        {integrations.map((i) => (
          <IntegrationCard key={i.name} {...i} />
        ))}
      </div>

      <div className="mt-6 grid grid-cols-2 items-start gap-4">
        <Card className="p-6">
          <h2 className="text-[17px] font-semibold">Envoyer une communauté</h2>

          <label className="mt-4 mb-2 block text-[13px] font-semibold">Communauté</label>
          <Select value={community} onChange={setCommunity} options={communityOptions} className="w-full py-2.5" />

          <label className="mt-4 mb-2 block text-[13px] font-semibold">Destination</label>
          <Select value={destination} onChange={setDestination} options={destinations} className="w-full py-2.5" />

          <div className="mt-4 rounded-lg border border-line/70 bg-[#f7f8fa] p-4">
            <div className="text-[13px] font-semibold">Tags transmis comme variables de personnalisation</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {personalisationVariables.map((v) => (
                <span key={v} className="rounded-md border border-line bg-white px-2 py-0.5 font-mono text-xs">
                  {v}
                </span>
              ))}
            </div>
          </div>

          {/* TODO : brancher sur POST /api/communities/:id/send (sprint 3) */}
          <Button className="mt-4 w-full py-3.5 text-[15px]">Envoyer {selectedCount} contacts</Button>
        </Card>

        <Card className="p-6">
          <h2 className="text-[17px] font-semibold">API Referow</h2>

          <label className="mt-4 mb-2 block text-[13px] font-semibold">Clé d'API</label>
          <div className="flex gap-2">
            <div className="flex-1 rounded-lg border border-line bg-[#f7f8fa] px-3.5 py-2.5 font-mono text-[13px]">
              {maskedKey}
            </div>
            <Button variant="secondary" className="py-2.5 font-medium" onClick={copyKey}>
              {copied ? 'Copié' : 'Copier'}
            </Button>
          </div>

          <h3 className="mt-4 mb-2 text-[13px] font-semibold">Exemple d'appel</h3>
          <pre className="rounded-lg bg-navy px-4 py-4 font-mono text-xs leading-relaxed text-slate-100">
            {`GET /api/v1/communities/dsi-banque/contacts
Authorization: Bearer rf_live_…

→ 200 OK · 128 contacts avec leurs tags`}
          </pre>

          <h3 className="mt-4 mb-1 text-[13px] font-semibold">Derniers appels</h3>
          <ul className="divide-y divide-line">
            {apiCalls.map((call) => (
              <li key={call.label} className="flex justify-between py-2.5 text-xs">
                <span className="font-mono">{call.label}</span>
                <span className="text-[13px] font-semibold text-green">{call.status}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  )
}
