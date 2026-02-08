# Cosmic Watch – Backend

Backend for **Cosmic Watch**: API Gateway and microservices (Node.js + Express).

## Structure

- **gateway/** – Single entry point; proxies and rate-limits; port **4000**
- **services/data-fetching/** – JPL SBDB API client, normalize, cache; port **4001**
- **services/risk-management/** – Risk Index calculation; port **4002**
- **services/auth/** – Google OAuth, JWT, watchlist; port **4003**
- **services/chat/** – Socket.IO chat rooms per asteroid; port **4004**
- **services/notification/** – Alert subscriptions; port **4005**

## Run locally

From this directory (`backend/`):

```bash
# Gateway (needs other services or Docker for full flow)
cd gateway && npm install && npm run dev

# Services (each in its own terminal)
cd services/data-fetching && npm install && npm run dev
cd services/risk-management && npm install && npm run dev
cd services/auth && npm install && npm run dev
```

Or run everything with Docker from the **repository root**:

```bash
docker compose up --build
```

**Where is the env file?** There is no backend-only env file by default. Use the **repo root** `.env` (copy from root `.env.example`). Docker Compose reads that file for all services. For local backend-only runs, you can copy `backend/.env.example` to `backend/.env` and set variables there, or export them in your shell.

## API

With the gateway running at `http://localhost:4000`:

- `GET /health` – Gateway health
- `GET /api/asteroids?sstr=...` – Asteroid search (proxied to data-fetching)
- `GET /api/asteroids/des/:des` – Asteroid by designation
- `GET /api/risk?sstr=...` – Risk for an asteroid
- `GET /api/auth/login/google`, `GET /api/auth/me`, `GET|POST|DELETE /api/auth/watchlist`
- `GET|POST /api/notifications/*`

See the root **README.md** and **postman/** collection for full API details.
