# Architecture

## 1. What are the moving pieces, and how do they talk to each other?

- **Frontend SPA (`frontend/`)**: Built with React, Vite, Tailwind CSS, React Router, and Recharts. Communicates with the backend over HTTP/JSON via a shared Axios client (`frontend/src/api/axios.js`) configured with `VITE_API_URL`, automatically attaching the JWT (`taskflow_token` from `localStorage`) as a `Bearer` token on each request.
- **Backend API (`backend/`)**: Express 5 REST server (`backend/src/server.js`) structured in layers:
  `Middleware (CORS, JSON parsing, request logger, rate limiters, JWT auth & role guards)` → `Routes` → `Controllers (Zod validation)` → `Services (business logic)` → `Prisma Client`.
- **Database (`PostgreSQL`)**: PostgreSQL 17 accessed through Prisma (`backend/prisma/schema.prisma`), storing users, projects, project memberships, tasks, task assignees, comments, task history, and alert dismissals.

## 2. Where does each piece run?

- **Local Development**:
  - **Frontend**: Vite dev server (`http://localhost:5173`)
  - **Backend**: Node/Express server (`http://localhost:5000`)
  - **Database**: PostgreSQL 17 in Docker (`taskflow-postgres`, mapped to `localhost:5433` via `backend/docker-compose.yml`)
- **Production**:
  - **Frontend**: Static bundle (`frontend/dist`) hosted on **Vercel**
  - **Backend**: Single Node web service hosted on **Render** (`trust proxy` enabled for Render's reverse proxy, `CORS_ORIGIN` set to the Vercel domain)
  - **Database**: Managed PostgreSQL connected via `DATABASE_URL`

## 3. What is the request path for one representative user action, end to end?

Example: **User Registration (`POST /api/auth/register`)**

1. The user submits the registration form in `frontend/src/pages/Register.jsx`, which calls `registerUser()` in `frontend/src/api/auth.api.js`.
2. Axios sends `POST ${VITE_API_URL}/auth/register` with `{ name, email, password }`.
3. On the backend (`backend/src/server.js`), the request passes through `cors`, `express.json()`, `requestLogger`, and `apiRateLimiter`, then matches `/api/auth/register` in `backend/src/routes/auth.routes.js`, where `authRateLimiter` enforces the stricter auth rate limit.
4. `register` in `backend/src/controllers/auth.controller.js` validates the payload with Zod (`registerSchema`) and calls `registerUser()` in `backend/src/services/auth.service.js`.
5. `registerUser()` checks for an existing email via Prisma, hashes the password with `bcrypt`, inserts the `User` row in PostgreSQL (default `role: MEMBER`), signs a JWT, and returns `201` with `{ user, token }`.
6. The frontend `AuthContext.login(token, user)` saves `taskflow_token` to `localStorage`, updates React auth state, and redirects to `/`.

## 4. What did you decide *not* to build, and why?

- **Redis-backed rate limiting**: Chose in-memory `express-rate-limit` instead of Redis/Upstash because the backend runs as a single free-tier Render instance; adding Redis would add external infrastructure without multi-instance traffic.
- **Separate `Manager` model or public role selector**: Kept a single `User` model with a `Role` enum (`MANAGER` | `MEMBER`) and locked public registration to `MEMBER` to prevent privilege escalation.
- **WebSockets / real-time push**: Used standard REST requests (plus lightweight client events like `taskflow:alerts-changed`) instead of WebSockets to keep the backend stateless and simple for free-tier hosting.
- **Cookie-based sessions / refresh-token rotation**: Used stateless JWTs in `localStorage` to avoid cross-origin cookie complexity across separate Vercel and Render domains.
