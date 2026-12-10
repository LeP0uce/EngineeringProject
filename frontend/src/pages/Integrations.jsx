import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogEyebrow,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { PageHeader, Select } from '@/components/kit.jsx'
import { cn } from '@/lib/utils'
import {
  apiCalls,
  apiKey,
  communities,
  contacts,
  destinations,
  integrations,
  personalisationVariables,
} from '@/data/mock.js'

const communityOptions = communities.map((c) => `${c.name} · ${c.count} contacts`)
const maskedKey = `${apiKey.slice(0, 8)}${'•'.repeat(12)}${apiKey.slice(-4)}`

// Chaque variable reprend la couleur de sa famille de tags (légende de l'écran Contacts)
const VARIABLE_STYLES = {
  fonction: 'bg-brand-soft text-brand',
  secteur: 'bg-green-soft text-green',
  niveau: 'bg-orange-soft text-orange',
  communaute: 'bg-neutral-soft text-ink/80',
}

function IntegrationCard({ letter, name, description, connected }) {
  return (
    <Card size="sm">
      <div className="flex items-center gap-3">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-tag bg-neutral-soft text-body font-semibold text-ink/70">
          {letter}
        </span>
        <span className="text-lead leading-tight font-semibold">{name}</span>
      </div>
      <p className="mt-3 text-caption text-muted">{description}</p>
      <span
        className={cn(
          'mt-2 inline-block rounded-full px-2.5 py-1 text-micro font-semibold',
          connected ? 'bg-green-soft text-green' : 'bg-neutral-soft text-ink/70',
        )}
      >
        {connected ? 'Connecté' : 'Non connecté'}
      </span>
    </Card>
  )
}

function VariableChips({ className }) {
  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      {personalisationVariables.map((v) => (
        <span key={v} className={cn('rounded-tag px-2 py-0.5 font-mono text-micro', VARIABLE_STYLES[v])}>
          {v}
        </span>
      ))}
    </div>
  )
}

// Tuile « d'où → vers où » du dialogue d'envoi
function FlowTile({ badge, title, meta }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 rounded-control bg-surface-subtle p-3">
      {badge}
      <div className="min-w-0 leading-tight">
        <div className="text-body font-semibold">{title}</div>
        <div className="text-micro text-muted">{meta}</div>
      </div>
    </div>
  )
}

function SendDialog({ community, destination }) {
  const [sent, setSent] = useState(false)
  const [tool, campaign] = destination.split(' · ')
  const letter = integrations.find((i) => i.name.toLowerCase().startsWith(tool.split(' ')[0].toLowerCase()))?.letter

  return (
    <Dialog onOpenChange={(open) => open && setSent(false)}>
      <DialogTrigger asChild>
        <Button size="lg" className="mt-4">
          Envoyer {community.count} contacts
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogEyebrow>{sent ? 'Envoi lancé' : `Envoi vers ${tool}`}</DialogEyebrow>
          <DialogTitle>{community.count} contacts</DialogTitle>
          <DialogDescription>
            {sent
              ? `« ${community.name} » est transmise à ${tool}. Le suivi apparaît dans « Derniers appels ».`
              : `Communauté « ${community.name} » : contacts et tags, sans envoi de message par Referow.`}
          </DialogDescription>
        </DialogHeader>

        {!sent && (
          <DialogBody>
            <div className="flex items-center gap-2">
              <FlowTile
                badge={
                  <span className="flex shrink-0 -space-x-1.5" aria-hidden="true">
                    {contacts.slice(0, 3).map((c) => (
                      <span
                        key={c.initials}
                        className="flex size-8 items-center justify-center rounded-full border-2 border-surface-subtle bg-brand-soft text-micro font-semibold text-brand"
                      >
                        {c.initials}
                      </span>
                    ))}
                  </span>
                }
                title={community.name}
                meta={`${community.count} contacts`}
              />
              <ArrowRight size={18} className="shrink-0 text-muted" aria-hidden="true" />
              <FlowTile
                badge={
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-tag bg-surface text-body font-semibold text-ink/70">
                    {letter}
                  </span>
                }
                title={tool}
                meta={campaign}
              />
            </div>
            <div className="mt-4 text-caption font-semibold">Variables transmises</div>
            <VariableChips className="mt-2" />
          </DialogBody>
        )}

        <DialogFooter>
          {sent ? (
            <DialogClose asChild>
              <Button className="ml-auto">Fermer</Button>
            </DialogClose>
          ) : (
            <>
              <DialogClose asChild>
                <Button variant="quiet">
                  Annuler
                </Button>
              </DialogClose>
              {/* TODO : brancher sur POST /api/communities/:id/send (sprint 3) */}
              <Button onClick={() => setSent(true)}>
                Envoyer vers {tool}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function Integrations() {
  const [community, setCommunity] = useState(communityOptions[0])
  const [destination, setDestination] = useState(destinations[0])
  const [copied, setCopied] = useState(false)

  const selected = communities[communityOptions.indexOf(community)]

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

      <div className="grid grid-cols-4 gap-gutter">
        {integrations.map((i) => (
          <IntegrationCard key={i.name} {...i} />
        ))}
      </div>

      <div className="mt-section grid grid-cols-2 items-start gap-gutter">
        <Card>
          <CardTitle>Envoyer une communauté</CardTitle>

          <label htmlFor="send-community" className="mt-4 mb-2 block text-caption font-semibold">
            Communauté
          </label>
          <Select id="send-community" value={community} onChange={setCommunity} options={communityOptions} className="w-full" />

          <label htmlFor="send-destination" className="mt-4 mb-2 block text-caption font-semibold">
            Destination
          </label>
          <Select id="send-destination" value={destination} onChange={setDestination} options={destinations} className="w-full" />

          <div className="mt-4 rounded-control border border-line/70 bg-surface-subtle p-4">
            <div className="text-caption font-semibold">Tags transmis comme variables de personnalisation</div>
            <VariableChips className="mt-2" />
          </div>

          <SendDialog community={selected} destination={destination} />
        </Card>

        <Card>
          <CardTitle>API Referow</CardTitle>

          <div className="mt-4 mb-2 text-caption font-semibold">Clé d'API</div>
          <div className="flex gap-2">
            <div className="flex h-control flex-1 items-center rounded-control border border-line bg-surface-subtle px-3.5 font-mono text-caption">
              {maskedKey}
            </div>
            <Button variant="secondary" className="font-medium" onClick={copyKey}>
              {copied ? 'Copié' : 'Copier'}
            </Button>
          </div>

          <h3 className="mt-4 mb-2 text-caption font-semibold">Exemple d'appel</h3>
          <pre className="rounded-control bg-navy p-4 font-mono text-micro leading-relaxed text-sidebar-text">
            {`GET /api/v1/communities/dsi-banque/contacts
Authorization: Bearer rf_live_…

→ 200 OK · 128 contacts avec leurs tags`}
          </pre>

          <h3 className="mt-4 mb-1 text-caption font-semibold">Derniers appels</h3>
          <ul className="divide-y divide-line">
            {apiCalls.map((call) => (
              <li key={call.label} className="flex justify-between py-2.5">
                <span className="font-mono text-micro">{call.label}</span>
                <span className="text-caption font-semibold text-green">{call.status}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  )
}
