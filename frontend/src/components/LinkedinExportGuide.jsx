import { useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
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
import { cn } from '@/lib/utils'
import { EmailStep, MenuStep, RequestStep, SettingsStep, ZipStep } from './guide-illustrations.jsx'

const ILLUSTRATIONS = [MenuStep, SettingsStep, RequestStep, EmailStep, ZipStep]

const PRIVACY_SETTINGS_URL = 'https://www.linkedin.com/psettings/data-privacy/'
const HELP_URL = 'https://www.linkedin.com/help/linkedin/answer/50191'

function ExtLink({ href, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 font-medium text-brand underline underline-offset-2 hover:text-brand-dark"
    >
      {children}
      <ExternalLink size={13} aria-hidden />
      <span className="sr-only">(nouvel onglet)</span>
    </a>
  )
}

// Libellés de l'interface française de LinkedIn, avec l'équivalent anglais.
const STEPS = [
  {
    title: 'Ouvrez les préférences de votre compte',
    body: (
      <>
        <p>
          Sur LinkedIn, ordinateur de préférence, cliquez sur votre photo « <strong>Moi</strong> » en haut à droite, puis sur
          « <strong>Préférences et confidentialité</strong> » (<em>Settings &amp; Privacy</em>).
        </p>
        <p className="mt-3">
          <ExtLink href={PRIVACY_SETTINGS_URL}>Ouvrir directement la confidentialité des données</ExtLink>
        </p>
      </>
    ),
  },
  {
    title: 'Allez dans « Confidentialité des données »',
    body: (
      <p>
        Dans le menu de gauche, choisissez « <strong>Confidentialité des données</strong> » (<em>Data privacy</em>). Dans la
        rubrique « Comment LinkedIn utilise vos données », cliquez sur « <strong>Télécharger vos données</strong> »
        (<em>Download your data</em>).
      </p>
    ),
  },
  {
    title: 'Demandez seulement vos relations',
    body: (
      <p>
        Cochez « <strong>Vous voulez quelque chose en particulier ?</strong> », puis la case « <strong>Relations</strong> »
        (<em>Connections</em>). Cliquez sur « <strong>Demander l'archive</strong> » (<em>Request archive</em>) et confirmez
        avec votre mot de passe. Inutile de demander l'archive complète : elle est bien plus longue à préparer.
      </p>
    ),
  },
  {
    title: 'Téléchargez l’archive reçue par email',
    body: (
      <p>
        LinkedIn vous écrit quand l'archive est prête : en général en quelques minutes, au plus tard sous 24 h. Cliquez sur
        le lien du mail et téléchargez le fichier ZIP. <strong>Le lien n'est valable que 72 heures.</strong>
      </p>
    ),
  },
  {
    title: 'Importez Connections.csv dans Referow',
    body: (
      <p>
        Ouvrez le ZIP et gardez le fichier <strong>Connections.csv</strong>. Importez-le tel quel : Referow ignore les notes
        placées en tête du fichier et associe les colonnes tout seul.
      </p>
    ),
  },
]

export default function LinkedinExportGuide({ onPickFile, className }) {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  const last = STEPS.length - 1
  const Illustration = ILLUSTRATIONS[step]
  const current = STEPS[step]

  const onOpenChange = (next) => {
    setOpen(next)
    if (next) setStep(0)
  }

  const onKeyDown = (e) => {
    if (e.target.closest('input, select, textarea')) return
    if (e.key === 'ArrowRight') setStep((s) => Math.min(s + 1, last))
    if (e.key === 'ArrowLeft') setStep((s) => Math.max(s - 1, 0))
  }

  const pickFile = () => {
    setOpen(false)
    // Laisse le dialogue se fermer avant d'ouvrir le sélecteur de fichiers.
    setTimeout(onPickFile, 0)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" className={className}>
          Voir le guide en 5 étapes
        </Button>
      </DialogTrigger>

      <DialogContent className="top-[6vh] max-h-[88vh] max-w-[44rem] overflow-y-auto" onKeyDown={onKeyDown}>
        <DialogHeader>
          <DialogEyebrow aria-live="polite">
            Étape {step + 1} sur {STEPS.length}
          </DialogEyebrow>
          <DialogTitle>{current.title}</DialogTitle>
          <DialogDescription className="sr-only">
            Guide pour exporter vos relations LinkedIn au format CSV et les importer dans Referow.
          </DialogDescription>
          <ol className="mt-4 flex gap-1.5" aria-label="Progression">
            {STEPS.map((s, i) => (
              <li key={s.title} className="flex-1">
                <button
                  type="button"
                  onClick={() => setStep(i)}
                  aria-label={`Étape ${i + 1} : ${s.title}`}
                  aria-current={i === step ? 'step' : undefined}
                  className={cn(
                    'block h-1.5 w-full cursor-pointer rounded-full transition-colors outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
                    i <= step ? 'bg-brand' : 'bg-white/80',
                  )}
                />
              </li>
            ))}
          </ol>
        </DialogHeader>

        <DialogBody>
          <svg
            viewBox="0 0 560 300"
            className="w-full"
            role="img"
            aria-label={`Schéma de l'étape ${step + 1} : ${current.title}`}
          >
            <Illustration />
          </svg>
          <div className="mt-4 text-body leading-relaxed text-ink/90">{current.body}</div>

          {step === 0 && (
            <div className="mt-4 rounded-control border border-orange/40 bg-orange-soft px-4 py-3 text-caption text-orange-ink">
              <strong>Exportez avant le 20 décembre 2026.</strong> À partir de cette date, LinkedIn retire l'email, la
              société et le poste de l'export des relations : il ne restera que le nom, l'URL du profil et la date de
              connexion, ce qui ne suffit pas pour classer vos contacts.{' '}
              <ExtLink href={HELP_URL}>Annonce de LinkedIn</ExtLink>
            </div>
          )}
        </DialogBody>

        <DialogFooter>
          <DialogClose asChild>
            <Button variant="quiet">Fermer</Button>
          </DialogClose>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
              Précédent
            </Button>
            {step < last ? (
              <Button onClick={() => setStep((s) => s + 1)}>Suivant</Button>
            ) : (
              <Button onClick={pickFile}>Choisir Connections.csv</Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
