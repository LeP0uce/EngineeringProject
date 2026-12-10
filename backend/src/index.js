import 'dotenv/config'
import { createApp } from './app.js'

const PORT = process.env.PORT || 3000
// Écoute sur la machine locale uniquement : l'API n'est pas joignable depuis le réseau (Wi-Fi de l'école…).
const HOST = process.env.HOST || '127.0.0.1'

createApp().listen(PORT, HOST, () => {
  console.log(`Backend démarré sur http://${HOST}:${PORT}`)
})
