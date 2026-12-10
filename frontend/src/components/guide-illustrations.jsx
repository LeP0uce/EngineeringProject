// Schémas simplifiés de l'interface LinkedIn pour le guide d'export.
// Volontairement neutres (couleurs Referow, sans logo ni charte LinkedIn) : ils montrent où cliquer,
// pas une copie de l'écran. Ils peuvent être remplacés par de vraies captures.

const C = {
  ink: 'var(--color-ink)',
  muted: 'var(--color-muted)',
  line: 'var(--color-line)',
  surface: 'var(--color-surface)',
  subtle: 'var(--color-surface-subtle)',
  page: 'var(--color-page)',
  brand: 'var(--color-brand)',
  brandSoft: 'var(--color-brand-soft)',
  green: 'var(--color-green)',
  greenSoft: 'var(--color-green-soft)',
}

function Text({ x, y, children, size = 11, weight = 400, fill = C.ink, anchor = 'start' }) {
  return (
    <text x={x} y={y} fontSize={size} fontWeight={weight} fill={fill} textAnchor={anchor} fontFamily="inherit">
      {children}
    </text>
  )
}

// Fenêtre de navigateur stylisée avec sa barre d'adresse.
function Frame({ url, children }) {
  return (
    <>
      <rect x="0.5" y="0.5" width="559" height="299" rx="10" fill={C.surface} stroke={C.line} />
      <path d="M0.5 10.5a10 10 0 0 1 10-10h539a10 10 0 0 1 10 10V30H0.5z" fill={C.subtle} />
      <line x1="0" y1="30" x2="560" y2="30" stroke={C.line} />
      {[16, 30, 44].map((cx) => (
        <circle key={cx} cx={cx} cy="15.5" r="4" fill={C.line} />
      ))}
      <rect x="64" y="7" width="300" height="17" rx="8.5" fill={C.surface} stroke={C.line} />
      <Text x={76} y={19} size={10} fill={C.muted}>
        {url}
      </Text>
      {children}
    </>
  )
}

// Élément à cliquer : cadre de la couleur de la marque.
function Highlight({ x, y, w, h, rx = 6 }) {
  return <rect x={x} y={y} width={w} height={h} rx={rx} fill={C.brandSoft} stroke={C.brand} strokeWidth="2" />
}

function Cursor({ x, y }) {
  return (
    <path
      transform={`translate(${x} ${y})`}
      d="M0 0 L0 17 L4.5 13 L7.5 20 L10.5 18.8 L7.6 12 L13 12 Z"
      fill={C.ink}
      stroke={C.surface}
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  )
}

// Ligne grise figurant du texte sans importance.
function Bar({ x, y, w, h = 7 }) {
  return <rect x={x} y={y} width={w} height={h} rx={h / 2} fill={C.line} />
}

export function MenuStep() {
  return (
    <Frame url="linkedin.com/feed">
      <rect x="0.5" y="30.5" width="559" height="40" fill={C.surface} />
      <line x1="0" y1="70" x2="560" y2="70" stroke={C.line} />
      <rect x="20" y="42" width="160" height="18" rx="9" fill={C.page} />
      {[250, 300, 350, 400].map((x) => (
        <g key={x}>
          <rect x={x} y="40" width="16" height="13" rx="3" fill={C.line} />
          <Bar x={x - 4} y={57} w={24} h={4} />
        </g>
      ))}
      <Highlight x={446} y={35} w={46} h={31} />
      <circle cx="469" cy="47" r="8" fill={C.muted} />
      <Text x={469} y={63} size={9} weight={600} anchor="middle">
        Moi ▾
      </Text>
      <rect x="330" y="76" width="200" height="150" rx="8" fill={C.surface} stroke={C.line} />
      <circle cx="354" cy="100" r="12" fill={C.line} />
      <Bar x={374} y={93} w={90} />
      <Bar x={374} y={104} w={120} h={5} />
      <line x1="330" y1="124" x2="530" y2="124" stroke={C.line} />
      <Text x={344} y={142} size={10} fill={C.muted}>
        Compte
      </Text>
      <Highlight x={338} y={150} w={184} h={24} />
      <Text x={346} y={166} size={11} weight={600}>
        Préférences et confidentialité
      </Text>
      <Bar x={346} y={186} w={80} />
      <Bar x={346} y={203} w={110} />
      <Cursor x={506} y={164} />
      {[96, 160].map((y) => (
        <g key={y}>
          <rect x="20" y={y} width="290" height="52" rx="8" fill={C.surface} stroke={C.line} />
          <circle cx="42" cy={y + 26} r="10" fill={C.line} />
          <Bar x={62} y={y + 17} w={150} />
          <Bar x={62} y={y + 30} w={210} h={5} />
        </g>
      ))}
    </Frame>
  )
}

export function SettingsStep() {
  const rail = ['Préférences du compte', 'Connexion et sécurité', 'Visibilité', 'Confidentialité des données', 'Publicité']
  return (
    <Frame url="linkedin.com/mypreferences">
      <rect x="0.5" y="30.5" width="170" height="269" fill={C.subtle} />
      <line x1="170" y1="30" x2="170" y2="300" stroke={C.line} />
      {rail.map((label, i) =>
        i === 3 ? (
          <g key={label}>
            <Highlight x={10} y={58 + i * 32} w={152} h={26} />
            <Text x={20} y={75 + i * 32} size={11} weight={600}>
              {label}
            </Text>
          </g>
        ) : (
          <Text key={label} x={20} y={75 + i * 32} size={11} fill={C.muted}>
            {label}
          </Text>
        ),
      )}
      <Text x={196} y={64} size={13} weight={700}>
        Comment LinkedIn utilise vos données
      </Text>
      <Bar x={196} y={84} w={250} />
      <line x1="196" y1="104" x2="536" y2="104" stroke={C.line} />
      <Highlight x={190} y={112} w={346} h={34} />
      <Text x={200} y={133} size={11} weight={600}>
        Télécharger vos données
      </Text>
      <Text x={526} y={133} size={11} fill={C.brand} anchor="end">
        Modifier ›
      </Text>
      <line x1="196" y1="156" x2="536" y2="156" stroke={C.line} />
      <Bar x={196} y={170} w={190} />
      <line x1="196" y1="192" x2="536" y2="192" stroke={C.line} />
      <Bar x={196} y={206} w={150} />
      <Cursor x={500} y={128} />
      <Cursor x={120} y={162} />
    </Frame>
  )
}

export function RequestStep() {
  const boxes = ['Articles', 'Relations', 'Invitations', 'Messages', 'Profil', 'Recommandations']
  return (
    <Frame url="linkedin.com/mypreferences/…">
      <Text x={24} y={60} size={13} weight={700}>
        Télécharger vos données
      </Text>
      <circle cx="31" cy="84" r="6" fill={C.surface} stroke={C.muted} />
      <Bar x={46} y={80} w={260} />
      <circle cx="31" cy="108" r="6" fill={C.surface} stroke={C.brand} strokeWidth="2" />
      <circle cx="31" cy="108" r="3" fill={C.brand} />
      <Text x={46} y={112} size={11} weight={600}>
        Vous voulez quelque chose en particulier ?
      </Text>
      {boxes.map((label, i) => {
        const x = 46 + (i % 3) * 150
        const y = 128 + Math.floor(i / 3) * 34
        const on = label === 'Relations'
        return (
          <g key={label}>
            {on && <Highlight x={x - 6} y={y - 4} w={120} h={26} />}
            <rect x={x} y={y + 2} width="14" height="14" rx="3" fill={on ? C.brand : C.surface} stroke={on ? C.brand : C.muted} />
            {on && <path d={`M${x + 3} ${y + 9} l3 3 l5 -6`} stroke={C.surface} strokeWidth="2" fill="none" />}
            <Text x={x + 22} y={y + 13} size={11} weight={on ? 600 : 400} fill={on ? C.ink : C.muted}>
              {label}
            </Text>
          </g>
        )
      })}
      <rect x="24" y="214" width="150" height="34" rx="17" fill={C.ink} />
      <rect x="20" y="210" width="158" height="42" rx="21" fill="none" stroke={C.brand} strokeWidth="2" />
      <Text x={99} y={235} size={11} weight={600} fill={C.surface} anchor="middle">
        Demander l'archive
      </Text>
      <Cursor x={162} y={236} />
    </Frame>
  )
}

export function EmailStep() {
  return (
    <Frame url="votre messagerie">
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <circle cx="36" cy={64 + i * 40} r="10" fill={i === 0 ? C.muted : C.line} />
          {i === 0 ? (
            <>
              <Text x={56} y={62} size={11} weight={700}>
                LinkedIn
              </Text>
              <Text x={56} y={77} size={11}>
                Votre archive de données LinkedIn est prête
              </Text>
            </>
          ) : (
            <>
              <Bar x={56} y={56 + i * 40} w={80} />
              <Bar x={56} y={69 + i * 40} w={220} h={5} />
            </>
          )}
        </g>
      ))}
      <line x1="20" y1="168" x2="540" y2="168" stroke={C.line} />
      <rect x="20" y="180" width="520" height="104" rx="8" fill={C.subtle} />
      <Bar x={36} y={196} w={300} />
      <Bar x={36} y={210} w={240} />
      <Highlight x={36} y={232} w={170} h={34} rx={17} />
      <Text x={121} y={253} size={11} weight={600} anchor="middle">
        Télécharger l'archive
      </Text>
      <Text x={224} y={253} size={10} fill={C.muted}>
        Lien valable 72 h
      </Text>
      <Cursor x={180} y={250} />
    </Frame>
  )
}

export function ZipStep() {
  const files = ['Connections.csv', 'Invitations.csv', 'Profile.csv', 'messages.csv']
  return (
    <Frame url="Téléchargements › Basic_LinkedInDataExport_….zip">
      <Text x={24} y={60} size={12} weight={700}>
        Basic_LinkedInDataExport_….zip
      </Text>
      {files.map((name, i) => {
        const y = 78 + i * 34
        const on = i === 0
        return (
          <g key={name}>
            {on && <Highlight x={18} y={y - 4} w={250} h={30} />}
            <path d={`M30 ${y + 2} h11 l5 5 v14 h-16 z`} fill={C.surface} stroke={on ? C.brand : C.muted} />
            <Text x={56} y={y + 17} size={11} weight={on ? 600 : 400} fill={on ? C.ink : C.muted}>
              {name}
            </Text>
          </g>
        )
      })}
      <path d="M280 93 C 330 93, 330 150, 376 150" stroke={C.brand} strokeWidth="2" fill="none" strokeDasharray="5 4" />
      <path d="M370 144 l8 6 l-8 6" stroke={C.brand} strokeWidth="2" fill="none" />
      <rect x="384" y="104" width="156" height="92" rx="10" fill={C.greenSoft} stroke={C.green} strokeDasharray="4 3" />
      <Text x={462} y={140} size={12} weight={700} fill={C.green} anchor="middle">
        Referow
      </Text>
      <Text x={462} y={158} size={11} fill={C.green} anchor="middle">
        écran Import
      </Text>
      <Cursor x={240} y={92} />
    </Frame>
  )
}

