# AI-LOG.md – LLM Usage for Cosmic Watch

This file documents how LLM (AI) assistance was used during the development of the Cosmic Watch platform.

## Scope of work

- **System architecture:** High-level design, service boundaries, data flow (ARCHITECTURE.md).
- **Backend:** Express.js microservices (Gateway, Data Fetching, Risk Management, Auth, Chat, Notification), JPL SBDB integration, normalization, caching, risk formula, JWT and Google OAuth, Socket.IO chat.
- **Frontend:** Next.js 14 App Router, TypeScript, dark/NASA theme, search and asteroid detail pages, watchlist, 3D orbit viewer (Three.js) with lazy loading.
- **DevOps:** Dockerfiles (multi-stage), docker-compose orchestration, environment variable layout.
- **Deliverables:** Postman collection, README, folder structure, clean REST API design.

## Decisions and patterns

- **JPL SBDB:** Single mandatory data source; `sstr` and `des` query params; optional `ca-data`, `phys-par`, `neo`; response normalized in the Data Fetching service for frontend and Risk service.
- **Risk Index:** Deterministic formula from diameter, velocity, MOID, PHA flag (and optional closest approach); 0–100 scale with low/moderate/high/critical bands.
- **Auth:** Google OAuth 2.0; JWT issued by Auth service; gateway forwards `/api/auth/*`; watchlist stored in Auth service (in-memory; can be replaced with DB).
- **3D orbits:** Three.js with EllipseCurve for orbits; log/normalized scaling for visibility; Sun, Earth, asteroid; OrbitControls for rotate/zoom; component lazy-loaded for performance.
- **No mock data:** All asteroid data comes from JPL SBDB; failures handled with 502 and user-facing error messages.

## Files and ownership

All code was generated or edited with LLM assistance. The repository is intended to be built, run, and extended by the user. No proprietary or non-redistributable code was introduced.

## Revisions

- Initial version: Full stack layout, backend services, frontend pages, 3D viewer, Docker, Postman, README, and AI-LOG created in one pass.
- Updates to this log should be appended with date and a short description of what changed.
