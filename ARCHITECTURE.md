# Cosmic Watch – System Architecture

## Overview

**Cosmic Watch** is a real-time NEO monitoring platform with a microservices backend, Next.js frontend, and 3D orbit visualization. All asteroid data comes from the **JPL Small-Body Database (SBDB) API** (`https://ssd-api.jpl.nasa.gov/sbdb.api`).

---

## High-Level Architecture

```
                    ┌─────────────────────────────────────────────────────────┐
                    │                     FRONTEND (Next.js)                    │
                    │  App Router • TypeScript • Dark/NASA Theme • Three.js 3D  │
                    └───────────────────────────┬──────────────────────────────┘
                                                │ HTTPS / WSS
                    ┌───────────────────────────▼──────────────────────────────┐
                    │                  API GATEWAY (Express)                     │
                    │  /api/asteroids  /api/risk  /api/auth  /api/chat  /api/notify │
                    └──┬────────┬────────┬────────┬────────┬────────────────────┘
                       │        │        │        │        │
        ┌──────────────┼────────┼────────┼────────┼────────┼──────────────┐
        │              │        │        │        │        │              │
        ▼              ▼        ▼        ▼        ▼        ▼              │
┌───────────────┐ ┌─────────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌─────────────┐ │
│ Data Fetching │ │  Risk   │ │ Auth │ │ Chat │ │Notify│ │   JPL SBDB  │ │
│   Service     │ │ Service │ │Service│ │Service│ │Service│ │   (NASA)   │ │
│ JPL fetch     │ │ Risk    │ │Google │ │Socket.│ │Alerts│ │  External   │ │
│ normalize     │ │ Index   │ │OAuth  │ │  IO  │ │      │ │    API      │ │
│ cache         │ │         │ │ JWT   │ │      │ │      │ └─────────────┘ │
└───────────────┘ └─────────┘ └──────┘ └──────┘ └──────┘                 │
        │                  │        │        │        │                    │
        └──────────────────┴────────┴────────┴────────┴────────────────────┘
                                    (internal network)
```

---

## Service Responsibilities

| Service | Port | Responsibility |
|--------|------|----------------|
| **API Gateway** | 4000 | Route requests, CORS, rate limiting, JWT validation |
| **Data Fetching** | 4001 | Call JPL SBDB API, normalize payloads, in-memory/Redis cache, rate-limit handling |
| **Risk Management** | 4002 | Compute Risk Index from diameter, velocity, miss distance, PHA flag; return 0–100 score |
| **Auth Service** | 4003 | Google OAuth 2.0, issue/verify JWT, user profile and watchlist storage |
| **Chat Service** | 4004 | Asteroid-specific rooms, Socket.IO, persist messages (optional DB) |
| **Notification Service** | 4005 | Subscribe to asteroids, trigger alerts (e.g. risk threshold, close approach) |

---

## Data Flow

1. **Asteroid search/detail**  
   Frontend → Gateway → Data Fetching Service → JPL SBDB API (`sstr=...` or `des=...`). Response normalized and cached.

2. **Risk analysis**  
   Frontend or Gateway sends asteroid identifier → Data Service (for orbit/physical data) → Risk Service computes index → response to client.

3. **Auth**  
   Frontend redirects to Google OAuth → Auth Service handles callback, creates/updates user, returns JWT. Protected routes validate JWT via Gateway or Auth Service.

4. **Chat**  
   Client connects to Chat Service via WebSocket (Socket.IO). Rooms keyed by asteroid designation. Messages broadcast to room.

5. **Notifications**  
   Authenticated user subscribes to asteroid(s) and thresholds in Notification Service; service uses risk/close-approach data to emit alerts (e.g. WebSocket or webhook).

---

## JPL SBDB API Integration

- **Base URL:** `https://ssd-api.jpl.nasa.gov/sbdb.api`
- **Query by name/designation:** `GET ?sstr=Apophis` or `?des=99942`
- **NEO-only:** `&neo=1`
- **Close approach data:** `&ca-data=1&ca-body=Earth`
- **Physical parameters (H, diameter):** `&phys-par=1`

Normalized internal shape (used by frontend and Risk Service) includes: `id`, `designation`, `name`, `neo`, `pha`, `orbitClass`, `orbit`, `elements`, `physPar`, `caData`, `moid`, etc.

---

## 3D Orbit Visualization (Three.js)

- **Components:** Sun (center), Earth (orbit), asteroid orbital path (from elements: a, e, i, om, w, ma or tp).
- **Scaling:** Log or normalized scale so Earth/asteroid orbits visible; distances in AU.
- **Controls:** OrbitControls – rotate, zoom, “focus asteroid” (camera lookAt + distance).
- **Loading:** 3D scene lazy-loaded (dynamic import) to keep initial bundle small.

---

## Security

- No secrets in repo; use environment variables and `.env.example` as template.
- JWT in HTTP-only cookie or Authorization header; short-lived access token, optional refresh.
- Google OAuth client ID/secret in Auth Service env only.
- CORS restricted to frontend origin; rate limiting on Gateway and Data Service.

---

## Deployment (Docker)

- **docker-compose.yml** defines: frontend, gateway, data-fetching, risk, auth, chat, notification.
- Each service has its own Dockerfile (multi-stage where applicable).
- Shared network; gateway targets service names (e.g. `http://data-fetching:4001`).
- Ready for cloud (e.g. single host or Kubernetes) with env-based config.

---

## Repository layout

- **frontend/** – Next.js app (standalone; can be built and deployed separately).
- **backend/** – Gateway + all microservices (gateway, data-fetching, risk-management, auth, chat, notification).
- Root **docker-compose.yml** orchestrates frontend and backend services together.

---

## Deliverables Checklist

- [x] Architecture document (this file)
- [x] Root folder structure (frontend/ and backend/ separated)
- [x] Backend: Gateway + Data, Risk, Auth, Chat, Notification services
- [x] Frontend: Next.js app, search, detail, watchlist, 3D orbit
- [x] WebSocket: Chat + live updates / risk alerts
- [x] Docker + docker-compose + .env.example
- [x] Postman collection for all APIs
- [x] README.md and AI-LOG.md
