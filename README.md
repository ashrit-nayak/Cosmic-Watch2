<<<<<<< HEAD
# Cosmic Watch – Interstellar Asteroid Tracker & Risk Analyzer

A production-ready, scalable full-stack platform for real-time Near-Earth Object (NEO) monitoring. It fetches asteroid data from the **JPL Small-Body Database (SBDB)**, visualizes orbits in **3D**, performs **risk analysis**, and lets **authenticated users** track, discuss, and receive alerts about asteroids.

## Features

- **Asteroid search** by name or designation (e.g. Apophis, 433, 99942)
- **Asteroid detail page** with orbital elements, close approaches, and hazard status
- **3D orbit visualization** (Three.js): Sun, Earth, asteroid orbit with rotate/zoom
- **Risk Index** (0–100) from diameter, velocity, miss distance, and PHA flag
- **Watchlist** (authenticated) and **Google OAuth 2.0** + JWT
- **Real-time chat** (Socket.IO) per asteroid (when chat service is running)
- **Notifications** service for risk and close-approach alerts

## Architecture

- **Frontend:** Next.js 14 (App Router), TypeScript, dark/NASA-style theme
- **Backend:** Express.js microservices behind an API Gateway
- **Data source:** JPL SBDB API (`https://ssd-api.jpl.nasa.gov/sbdb.api`) – no mock data
- **Containers:** Docker + docker-compose for all services

See [ARCHITECTURE.md](./ARCHITECTURE.md) for the full system design.

## Quick start

### Prerequisites

- Node.js 20+
- Docker & Docker Compose (optional, for full stack)
- Google OAuth credentials (for auth/watchlist)

### 1. Environment

```bash
cp .env.example .env
# Edit .env: set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, JWT_SECRET.
# For auth callback when using gateway: AUTH_CALLBACK_URL=http://localhost:4000/api/auth/callback/google
```

### 2. Run with Docker (recommended)

```bash
docker compose up --build
```

- Frontend: http://localhost:3000  
- API Gateway: http://localhost:4000  

### 3. Run locally (development)

**Backend** (from repo root):

```bash
cd backend/gateway       && npm install && npm run dev   # Terminal 1
cd backend/services/data-fetching && npm install && npm run dev   # Terminal 2
cd backend/services/risk-management && npm install && npm run dev  # Terminal 3
cd backend/services/auth && npm install && npm run dev   # Terminal 4 (optional)
```

**Frontend** (separate):

```bash
cd frontend && npm install && npm run dev
```

Set in frontend `.env.local`:

- `NEXT_PUBLIC_API_URL=http://localhost:4000`
- `NEXT_PUBLIC_WS_URL=http://localhost:4000` (for chat)

## API

All HTTP APIs are behind the gateway at `http://localhost:4000`:

| Path | Description |
|------|-------------|
| `GET /health` | Gateway health |
| `GET /api/asteroids?sstr=...` | Search asteroid (JPL SBDB) |
| `GET /api/asteroids/des/:des` | Get asteroid by designation |
| `GET /api/risk?sstr=...` | Get risk index for asteroid |
| `POST /api/risk/compute` | Compute risk from body params |
| `GET /api/auth/login/google` | Redirect to Google OAuth |
| `GET /api/auth/me` | Current user (Bearer token) |
| `GET/POST/DELETE /api/auth/watchlist` | Watchlist (auth) |
| `GET/POST /api/notifications/*` | Subscriptions & alerts (auth) |

A **Postman collection** is in `postman/Cosmic-Watch-API.postman_collection.json`. Import it and set the `token` variable after logging in via Google.

## Project structure

```
.
├── ARCHITECTURE.md
├── README.md
├── AI-LOG.md
├── .env.example
├── docker-compose.yml
├── frontend/                 # Frontend – Next.js App Router (standalone)
│   ├── src/app/
│   ├── src/components/       # Header, HazardBadge, OrbitViewer (Three.js)
│   └── src/lib/api.ts
├── backend/                  # Backend – API Gateway + microservices
│   ├── gateway/              # Express API Gateway
│   └── services/
│       ├── data-fetching/    # JPL SBDB fetch, normalize, cache
│       ├── risk-management/   # Risk Index
│       ├── auth/             # Google OAuth, JWT, watchlist
│       ├── chat/             # Socket.IO rooms per asteroid
│       └── notification/     # Alerts
└── postman/
    └── Cosmic-Watch-API.postman_collection.json
```

**Frontend** and **backend** are separate: each can be developed, built, and deployed independently. The root `docker-compose.yml` orchestrates both when running the full stack.

## Security

- No secrets in repo; use `.env` and `.env.example`.
- JWT for authenticated routes; Google OAuth for sign-in.
- CORS restricted to frontend origin; rate limiting on the gateway.

## License

MIT.
=======
# Cosmic-Watch
Cosmic Watch is a full-stack web application built with Next.js and React that provides real-time cosmic and astronomy data through external APIs. It features a clean, modern, and interactive UI designed to visualize space insights efficiently.
>>>>>>> f52e9544f2849692f7039f961098d5a374b0adf2
