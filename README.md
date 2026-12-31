# EngineeringProject

Projet avec un front React (Vite) et un back Node.js (Express).

```
frontend/   React + Vite      → http://localhost:5173
backend/    Express (API)     → http://localhost:3000
```

## Installation

```bash
cd backend && npm install
cd ../frontend && npm install
```

## Lancer en développement

Dans deux terminaux :

```bash
cd backend && npm run dev
```

```bash
cd frontend && npm run dev
```

Le front redirige les appels `/api/*` vers le back (proxy configuré dans `frontend/vite.config.js`).

## Base de données et tests du back

Docker doit être lancé. La première fois :

```bash
cd backend
cp .env.example .env     # puis remplir SESSION_SECRET, INTEGRATION_ENC_KEY et DEMO_PASSWORD
npm run db:up            # PostgreSQL dans Docker
npm run db:migrate       # tables de la base de démo et de la base de test
npm run seed:demo        # compte demo@referow.test et communauté fictive
npm test
```

## Configurer un webhook n8n

Referow transmet une communauté (contacts et tags) à n8n, Make ou Zapier. Il n'envoie lui-même aucun email.

**Dans n8n**

1. Créer un workflow qui commence par un nœud **Webhook**, méthode **POST**.
2. Dans **Authentication**, choisir **Header Auth**, puis créer un identifiant :
   - **Name** : `X-Referow-Secret`
   - **Value** : un secret d'au moins 16 caractères, le même que dans Referow.
3. Copier l'URL de test (**Test URL**) et cliquer sur **Listen for test event**.

**Dans Referow** (pas encore d'écran : passer par l'API)

4. Se connecter, puis enregistrer le webhook. La réponse contient l'`id` de l'intégration.

   ```bash
   curl -c cookies.txt -H 'Content-Type: application/json' \
     -d '{"email":"demo@referow.test","password":"<DEMO_PASSWORD>"}' \
     http://localhost:3000/api/auth/login

   curl -b cookies.txt -H 'Content-Type: application/json' \
     -d '{"name":"n8n","url":"<URL du webhook>","secret":"<secret>"}' \
     http://localhost:3000/api/integrations
   ```

5. Envoyer l'événement de test : n8n doit recevoir `integration.test`.

   ```bash
   curl -b cookies.txt -X POST http://localhost:3000/api/integrations/<id>/test
   ```

6. Activer le workflow, puis enregistrer l'**URL de production** dans Referow : l'URL de test ne répond que pendant l'écoute. Une intégration ne se modifie pas : supprimer celle de test et en créer une nouvelle.
7. Envoyer une communauté (son identifiant est affiché par `npm run seed:demo`) :

   ```bash
   curl -b cookies.txt -H 'Content-Type: application/json' -d '{"integrationId":"<id>"}' \
     http://localhost:3000/api/communities/<id de la communauté>/sends
   ```

Supprimer `cookies.txt` ensuite : il donne accès à la session.

**n8n sur la même machine** : mettre `ALLOW_LOCAL_WEBHOOKS=true` dans `backend/.env` et utiliser une URL en `http://localhost:5678/...`. Sans cela, seules les URL `https` vers une adresse publique sont acceptées.

**Éviter les doublons** : un réessai peut livrer deux fois le même message. L'en-tête `X-Referow-Delivery` identifie l'envoi, mais il est commun à tous ses lots. Au-delà de 500 contacts, dédupliquer sur `X-Referow-Delivery` **et** `batch.index`, sinon les lots 2 et suivants seraient ignorés.

### Routes

Toutes demandent une session, sauf la connexion.

| Route | Rôle |
| --- | --- |
| `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` | Session |
| `POST /api/integrations` | Enregistrer un webhook `{ name, url, secret }` |
| `GET /api/integrations` | Lister, avec le secret masqué et le domaine seul |
| `DELETE /api/integrations/:id` | Supprimer (l'historique est conservé) |
| `POST /api/integrations/:id/test` | Envoyer `integration.test` |
| `POST /api/communities/:id/sends` | Envoyer une communauté `{ integrationId }` |
| `GET /api/sends?limit=20` | Historique des envois |

Un envoi refusé par l'outil répond quand même 201 : le résultat est dans `status` (`réussi` ou `échec`) et `error`.
