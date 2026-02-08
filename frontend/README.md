# Cosmic Watch – Frontend

Next.js 14 (App Router) frontend for **Cosmic Watch – Interstellar Asteroid Tracker & Risk Analyzer**.

## Stack

- Next.js 14, TypeScript, Tailwind CSS
- Three.js (3D orbit visualization, lazy-loaded)
- Dark / NASA-style theme

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app expects the API gateway at **http://localhost:4000**. Set in `.env.local` if different:

```env
NEXT_PUBLIC_API_URL=http://localhost:4000
NEXT_PUBLIC_WS_URL=http://localhost:4000
```

## Build

```bash
npm run build
npm start
```

## Structure

- `src/app/` – Pages (search, asteroid detail, watchlist, auth callback)
- `src/components/` – Header, HazardBadge, OrbitViewer (Three.js)
- `src/lib/api.ts` – API client (asteroids, risk, auth, watchlist)

The **backend** (gateway + services) lives in the repository under `backend/`. See the root **README.md** for full-stack setup and Docker.
