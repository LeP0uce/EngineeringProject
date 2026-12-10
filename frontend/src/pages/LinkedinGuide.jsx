import { Link } from 'react-router'
import { ArrowLeft, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Callout, PageHeader } from '@/components/kit.jsx'
import menuVous from '@/assets/guide-linkedin/1-menu-vous.webp'
import confidentialite from '@/assets/guide-linkedin/2-confidentialite.webp'
import telecharger from '@/assets/guide-linkedin/3-telecharger-vos-donnees.webp'
import demander from '@/assets/guide-linkedin/4-demander-les-archives.webp'
import demandeEnCours from '@/assets/guide-linkedin/5-demande-en-cours.webp'

const PRIVACY_SETTINGS_URL = 'https://www.linkedin.com/psettings/data-privacy/'
const HELP_URL = 'https://www.linkedin.com/help/linkedin/answer/50191'

function ExtLink({ href, children }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-brand underline underline-offset-2 hover:text-brand-dark"
    >
      {children}
      <ExternalLink size={13} aria-hidden className="ml-1 inline align-[-1px]" />
      <span className="sr-only">(nouvel onglet)</span>
    </a>
  )
}

// Captures de l'interface française de LinkedIn sur ordinateur (décembre 2026), recadrées et floutées.
const STEPS = [
  {
    title: 'Ouvrez « Préférences et confidentialité »',
    text: (
      <>
        <p>
          Sur LinkedIn, cliquez sur votre photo «&nbsp;<strong>Vous</strong>&nbsp;» en haut à droite, puis sur «&nbsp;<strong>Préférences et confidentialité</strong>&nbsp;».
        </p>
        <p className="mt-3">
          <ExtLink href={PRIVACY_SETTINGS_URL}>Raccourci : la page Confidentialité des données</ExtLink>
        </p>
      </>
    ),
    image: { src: menuVous, width: 690, height: 820, alt: 'Menu « Vous » de LinkedIn ouvert, « Préférences et confidentialité » entouré.' },
  },
  {
    title: 'Choisissez « Confidentialité des données »',
    text: <p>Dans le menu de gauche de la page Préférences.</p>,
    image: {
      src: confidentialite,
      width: 400,
      height: 876,
      alt: 'Page Préférences de LinkedIn, « Confidentialité des données » entouré dans le menu de gauche.',
    },
  },
  {
    title: 'Cliquez sur « Télécharger vos données »',
    text: <p>C'est la deuxième ligne de la rubrique «&nbsp;Comment LinkedIn utilise vos données&nbsp;».</p>,
    image: {
      src: telecharger,
      width: 1104,
      height: 678,
      alt: 'Rubrique « Comment LinkedIn utilise vos données », ligne « Télécharger vos données » entourée.',
    },
  },
  {
    title: 'Cochez la première option, puis « Demander les archives »',
    text: (
      <>
        <p>
          La première option, «&nbsp;<strong>Téléchargez des archives de données plus importantes, comprenant les relations</strong>{' '}
          …&nbsp;», est la seule qui contient vos relations.
        </p>
        <p className="mt-3">
          N'utilisez pas «&nbsp;Vous recherchez quelque chose en particulier ?&nbsp;» : sa liste (Articles, Invitations, Profil,
          Recommandations, Inscription) ne propose pas les relations.
        </p>
      </>
    ),
    image: {
      src: demander,
      width: 1140,
      height: 670,
      alt: 'Page « Télécharger mes données » : la première option est cochée et le bouton « Demander les archives » est entouré.',
    },
  },
  {
    title: 'Attendez l’e-mail de LinkedIn',
    text: (
      <p>
        La page affiche «&nbsp;<strong>Demande en cours</strong>&nbsp;». LinkedIn annonce environ 24 heures et vous prévient par
        e-mail quand l'archive est prête.
      </p>
    ),
    image: {
      src: demandeEnCours,
      width: 1140,
      height: 505,
      alt: 'Confirmation de LinkedIn : la demande d’archive est enregistrée, bouton « Demande en cours ».',
    },
  },
  {
    title: 'Importez Connections.csv dans Referow',
    text: (
      <>
        <p>
          Téléchargez l'archive depuis le lien de l'e-mail : c'est un fichier ZIP. Ouvrez-le, puis importez le fichier{' '}
          <strong>Connections.csv</strong> qu'il contient.
        </p>
        <Button asChild className="mt-4">
          <Link to="/import">Importer Connections.csv</Link>
        </Button>
      </>
    ),
  },
]

// Les captures sont prises sur un écran haute densité : à 60 % de leur taille, le texte de LinkedIn
// s'affiche à peu près à la taille du texte de Referow, et toutes les captures ont la même échelle.
const SCREENSHOT_SCALE = 0.6

function Step({ number, title, text, image }) {
  return (
    <li className="grid grid-cols-[minmax(0,19rem)_minmax(0,1fr)] gap-x-10 border-t border-line py-8 first:border-t-0 first:pt-0 last:pb-0">
      <div>
        <div className="flex items-baseline gap-3">
          <span
            aria-hidden
            className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-caption font-semibold text-white"
          >
            {number}
          </span>
          <h2 className="text-heading font-semibold">
            <span className="sr-only">Étape {number} : </span>
            {title}
          </h2>
        </div>
        <div className="mt-3 pl-10 text-body leading-relaxed text-ink/85">{text}</div>
      </div>
      {image && (
        <a href={image.src} target="_blank" rel="noopener noreferrer" title="Ouvrir la capture en grand" className="block w-fit">
          <img
            src={image.src}
            width={image.width}
            height={image.height}
            alt={image.alt}
            loading="lazy"
            style={{ maxWidth: Math.round(image.width * SCREENSHOT_SCALE) }}
            className="h-auto w-full rounded-control border border-line bg-surface"
          />
        </a>
      )}
    </li>
  )
}

export default function LinkedinGuide() {
  return (
    <div className="max-w-[72rem]">
      <PageHeader
        title="Exporter vos relations LinkedIn"
        subtitle="Six étapes sur ordinateur. LinkedIn met environ 24 heures à préparer le fichier."
        action={
          <Button asChild variant="secondary">
            <Link to="/import">
              <ArrowLeft size={16} aria-hidden />
              Retour à l'import
            </Link>
          </Button>
        }
      />

      <Callout tone="orange" className="mb-gutter text-body">
        <strong>Demandez votre archive dès maintenant.</strong> LinkedIn l'annonce sur cette même page : «&nbsp;à compter de
        décembre 2026, le téléchargement de vos données n'inclut plus les adresses e-mail, les entreprises actuelles ou les
        postes de vos relations&nbsp;». Sans société ni poste, Referow ne peut pas classer vos contacts.{' '}
        <ExtLink href={HELP_URL}>Article d'aide de LinkedIn</ExtLink>
      </Callout>

      <Card>
        <ol>
          {STEPS.map((step, i) => (
            <Step key={step.title} number={i + 1} {...step} />
          ))}
        </ol>
      </Card>
    </div>
  )
}
