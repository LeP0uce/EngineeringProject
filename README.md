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
