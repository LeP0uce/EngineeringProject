// Messageries gratuites ou grand public : un email sur ces domaines est un « Email perso ».
// Les règles CNIL de prospection sont plus strictes pour ces adresses (alerte avant envoi, EF-44).
export const FREEMAIL_DOMAINS = new Set([
  'gmail.com', 'googlemail.com',
  'hotmail.com', 'hotmail.fr', 'outlook.com', 'outlook.fr', 'live.com', 'live.fr', 'msn.com',
  'yahoo.com', 'yahoo.fr', 'ymail.com',
  'icloud.com', 'me.com', 'mac.com',
  'aol.com', 'aol.fr',
  'orange.fr', 'wanadoo.fr', 'free.fr', 'sfr.fr', 'neuf.fr', 'laposte.net', 'bbox.fr', 'numericable.fr',
  'aliceadsl.fr', 'club-internet.fr', 'noos.fr', 'cegetel.net',
  'gmx.fr', 'gmx.com', 'gmx.de', 'web.de',
  'protonmail.com', 'proton.me', 'pm.me', 'tutanota.com',
  'yandex.com', 'mail.com', 'zoho.com', 'hey.com',
])
