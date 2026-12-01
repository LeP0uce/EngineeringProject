// Données fictives reprises de la maquette.
// À remplacer par les appels à l'API Express (/api/...) au fil des sprints.

export const currentUser = {
  name: 'Marc Wolff',
  firstName: 'Marc',
  company: 'Stratow SAS',
  initials: 'MW',
}

export const dashboardStats = {
  uniqueContacts: 4963,
  importedRows: 5000,
  mergedDuplicates: 37,
  taggedPercent: 91,
  taggedCount: 4532,
  taggingDuration: '6 min',
  toReview: 214,
  communities: 6,
  communitiesSent: 2,
  lastImport: "aujourd'hui à 14 h 12",
}

export const functionBreakdown = [
  { label: 'Commercial', count: 1104 },
  { label: 'IT / DSI', count: 948 },
  { label: 'Autre / inconnu', count: 765, unknown: true },
  { label: 'Finance', count: 701 },
  { label: 'Direction générale', count: 612 },
  { label: 'Marketing', count: 523 },
  { label: 'Achats', count: 310 },
]

export const recentActivity = [
  {
    title: 'Communauté « DSI Banque & Assurance » envoyée vers lemlist',
    meta: "128 contacts · aujourd'hui, 15 h 40",
  },
  { title: 'Tagging IA terminé', meta: '4 532 contacts tagués, 214 à vérifier · 14 h 18' },
  { title: 'Import de linkedin_connections.csv', meta: '5 000 lignes, 37 doublons fusionnés · 14 h 12' },
]

export const aiSuggestion = {
  count: 43,
  text: "43 directeurs financiers de l'industrie ne sont dans aucune communauté. En créer une ?",
  shortText: "43 directeurs financiers de l'industrie n'appartiennent à aucune communauté.",
}

// ---- Import ----

export const importFile = {
  name: 'linkedin_connections.csv',
  rows: 5000,
  columns: 7,
  format: 'LinkedIn',
}

export const REFEROW_FIELDS = ['Prénom', 'Nom', 'Email', 'Société', 'Poste', 'Date de connexion', 'Ignorer']

export const columnMapping = [
  { column: 'First Name', example: 'Camille', field: 'Prénom', ai: '—' },
  { column: 'Last Name', example: 'Laurent', field: 'Nom', ai: '—' },
  { column: 'Email Address', example: 'c.laurent@banque-horizon.fr', field: 'Email', ai: 'Oui : email pro ou perso' },
  { column: 'Company', example: 'Banque Horizon', field: 'Société', ai: 'Oui : secteur' },
  { column: 'Position', example: 'Directrice des systèmes d’information', field: 'Poste', ai: 'Oui : fonction et niveau' },
  { column: 'Connected On', example: '12 mars 2021', field: 'Date de connexion', ai: 'Oui : ancienneté' },
  { column: 'URL', example: 'linkedin.com/in/…', field: 'Ignorer', ai: '—' },
]

export const importSummary = {
  rowsRead: 5000,
  duplicates: 37,
  withoutEmail: 412,
  unique: 4963,
}

// ---- Contacts ----

export const FUNCTION_FILTERS = ['Toutes', 'IT / DSI', 'Finance', 'Commercial', 'Achats', 'Marketing']

export const contacts = [
  {
    initials: 'CL',
    name: 'Camille Laurent',
    title: 'Directrice des systèmes d’information',
    company: 'Banque Horizon',
    tags: [
      { label: 'IT / DSI', type: 'fonction' },
      { label: 'Banque & finance', type: 'secteur' },
      { label: 'Décideur', type: 'niveau' },
      { label: 'Email pro', type: 'email' },
    ],
    lastContact: 'il y a 3 semaines',
  },
  {
    initials: 'TN',
    name: 'Thomas Nguyen',
    title: 'Head of Data',
    company: 'Finéo Assurances',
    tags: [
      { label: 'IT / DSI', type: 'fonction' },
      { label: 'Assurance', type: 'secteur' },
      { label: 'Manager', type: 'niveau' },
      { label: 'Email pro', type: 'email' },
    ],
    lastContact: 'il y a 2 ans',
  },
  {
    initials: 'SB',
    name: 'Sarah Benali',
    title: 'Directrice financière',
    company: 'Verdane Industrie',
    tags: [
      { label: 'Finance', type: 'fonction' },
      { label: 'Industrie', type: 'secteur' },
      { label: 'Décideur', type: 'niveau' },
      { label: 'Email pro', type: 'email' },
    ],
    lastContact: 'il y a 8 mois',
  },
  {
    initials: 'KH',
    name: 'Karim Haddad',
    title: 'Directeur commercial',
    company: 'Nexo Logistique',
    tags: [
      { label: 'Commercial', type: 'fonction' },
      { label: 'Transport & logistique', type: 'secteur' },
      { label: 'Décideur', type: 'niveau' },
      { label: 'Email pro', type: 'email' },
    ],
    lastContact: 'il y a 1 an',
  },
  {
    initials: 'IM',
    name: 'Inès Martin',
    title: 'Responsable achats',
    company: 'Groupe Altéa',
    tags: [
      { label: 'Achats', type: 'fonction' },
      { label: 'Distribution', type: 'secteur' },
      { label: 'Manager', type: 'niveau' },
      { label: 'Email pro', type: 'email' },
    ],
    lastContact: 'il y a 4 mois',
  },
  {
    initials: 'HP',
    name: 'Hugo Petit',
    title: 'CTO',
    company: 'Lumio Santé',
    tags: [
      { label: 'IT / DSI', type: 'fonction' },
      { label: 'Santé', type: 'secteur' },
      { label: 'Décideur', type: 'niveau' },
      { label: 'Email pro', type: 'email' },
    ],
    lastContact: 'il y a 3 ans',
  },
  {
    initials: 'LF',
    name: 'Léa Fontaine',
    title: 'Consultante BI',
    company: 'Datasens',
    tags: [
      { label: 'IT / DSI', type: 'fonction' },
      { label: 'Conseil', type: 'secteur' },
      { label: 'Niveau ?', type: 'uncertain' },
      { label: 'Email pro', type: 'email' },
    ],
    lastContact: 'jamais',
  },
  {
    initials: 'JM',
    name: 'Julien Moreau',
    title: 'Développeur full-stack',
    company: 'Studio Kappa',
    tags: [
      { label: 'IT / DSI', type: 'fonction' },
      { label: 'Logiciel', type: 'secteur' },
      { label: 'Opérationnel', type: 'niveau' },
      { label: 'Email perso', type: 'email' },
    ],
    lastContact: 'il y a 6 mois',
  },
  {
    initials: 'ÉG',
    name: 'Émilie Garnier',
    title: 'Chargée de communication',
    company: 'Ville de Rennes',
    tags: [
      { label: 'Marketing', type: 'fonction' },
      { label: 'Secteur public', type: 'secteur' },
      { label: 'Opérationnel', type: 'niveau' },
      { label: 'Email pro', type: 'email' },
    ],
    lastContact: 'il y a 2 ans',
  },
  {
    initials: 'NR',
    name: 'Nicolas Roux',
    title: 'Poste non renseigné',
    company: '—',
    tags: [
      { label: 'À qualifier', type: 'uncertain' },
      { label: 'Email perso', type: 'email' },
    ],
    lastContact: 'jamais',
  },
]

// ---- Tagging IA ----

export const taggingResult = {
  total: 4963,
  confident: 4532,
  uncertain: 214,
  noInfo: 217,
  duration: '6 min',
}

export const FUNCTION_TAGS = ['Direction générale', 'IT / DSI', 'Finance', 'Commercial', 'Marketing', 'Achats', 'RH']
export const LEVEL_TAGS = ['Décideur', 'Manager', 'Opérationnel']
export const SECTOR_SUMMARY = '14 secteurs (banque, santé, industrie, logiciel…)'

export const reviewQueue = [
  {
    id: 1,
    name: 'Léa Fontaine',
    meta: 'Consultante BI · Datasens',
    field: 'Niveau',
    value: 'Opérationnel',
    confidence: 62,
    reason: '« Consultante » sans indication de séniorité.',
  },
  {
    id: 2,
    name: 'Paul Mercier',
    meta: 'Partner · Altis Conseil',
    field: 'Niveau',
    value: 'Décideur',
    confidence: 71,
    reason: '« Partner » désigne souvent un associé.',
  },
  {
    id: 3,
    name: 'Yanis Dubois',
    meta: 'Growth Hacker · Finly',
    field: 'Fonction',
    value: 'Marketing',
    confidence: 68,
    reason: 'Le growth touche au marketing et à la vente.',
  },
  {
    id: 4,
    name: 'Chloé Bernard',
    meta: 'Office manager · Kalia',
    field: 'Fonction',
    value: 'Direction générale',
    confidence: 55,
    reason: 'Poste transverse : RH ou achats possibles.',
  },
  {
    id: 5,
    name: 'Antoine Leroy',
    meta: 'Poste vide · email gmail.com',
    field: null,
    value: 'À qualifier',
    confidence: null,
    reason: 'Aucune donnée exploitable : à compléter à la main.',
  },
]

// ---- Micro-communautés ----

export const communities = [
  { name: 'DSI Banque & Assurance', status: 'Envoyée vers lemlist · aujourd’hui', count: 128 },
  { name: 'Décideurs Santé', status: 'Envoyée vers lemlist · hier', count: 96 },
  { name: 'Acheteurs Distribution', status: 'Enregistrée', count: 71 },
  { name: 'Développeurs (email perso)', status: 'Enregistrée', count: 212 },
  { name: 'Marketing Secteur public', status: 'Enregistrée', count: 38 },
  { name: 'Directeurs financiers Industrie', status: 'Suggérée par l’IA', count: 43 },
]

// Nombre de contacts de « DSI Banque & Assurance » par niveau (simulation)
export const levelCounts = { Décideur: 128, Manager: 74, Opérationnel: 51 }

// ---- Intégrations & API ----

export const integrations = [
  { letter: 'L', name: 'lemlist', description: 'Prospection par email personnalisée', connected: true },
  {
    letter: 'W',
    name: 'Webhook (n8n, Make, Zapier)',
    description: 'Connecteur générique vers n’importe quel outil',
    connected: true,
  },
  { letter: 'H', name: 'HubSpot', description: 'Synchroniser les communautés comme listes CRM', connected: false },
  { letter: 'B', name: 'Brevo', description: 'Newsletters et campagnes email', connected: false },
]

export const destinations = ['lemlist · campagne « Relance DSI T1 »', 'Webhook n8n · workflow « Referow »']

export const personalisationVariables = ['fonction', 'secteur', 'niveau', 'communaute']

export const apiKey = 'rf_live_8c2d41e7b09f3f9a'

export const apiCalls = [
  { label: 'POST lemlist · 128 contacts', status: 'Réussi' },
  { label: 'POST webhook n8n · 96 contacts', status: 'Réussi' },
  { label: 'GET /communities · 6 résultats', status: 'Réussi' },
]

// Format français des nombres : 4963 -> « 4 963 »
export const formatNumber = (n) => n.toLocaleString('fr-FR')
