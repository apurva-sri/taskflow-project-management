# TaskFlow — Project & Task Tracking

TaskFlow is a full-stack project and task tracking application built for teams managing multiple client engagements. Managers set up projects, control membership, and track portfolio health on a live dashboard, while team members manage assigned work, dependencies, and overdue alerts.

- **Live App:** https://taskflow-lemon-nine.vercel.app/login
- **API Health Check:** https://taskflow-backend-f06l.onrender.com/api/health
- **Submission & Demo Credentials:** See [SUBMISSION.md](SUBMISSION.md)

> **Note:** The backend is hosted on Render's free tier and sleeps when idle. The first request after inactivity may take 30–60 seconds to wake up.

---

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS, React Router, Axios, Recharts, Lucide Icons (hosted on **Vercel**)
- **Backend:** Node.js, Express 5, Prisma ORM, Zod, JWT (`jsonwebtoken`), `bcrypt`, `express-rate-limit` (hosted on **Render**)
- **Database:** PostgreSQL 17 (hosted on **Supabase** in production; Docker Compose locally)

---

## Core Features

- **Role-Based Access Control (`MANAGER` / `MEMBER`):** Server-enforced permissions via JWT + role/membership middleware.
  - Shared login (`POST /api/auth/login`) for both roles.
  - Public registration (`POST /api/auth/register`) always assigns `MEMBER`.
  - Manager-only endpoint (`POST /api/users/managers`) lets an existing manager create another manager from `/members`.
- **Projects & Members:** Create, edit, archive, and restore projects; manage project membership (removing a member automatically unassigns them from that project's tasks).
- **Task Lifecycle & Dependencies:** Strict server-enforced state machine (`BACKLOG → IN_PROGRESS → IN_REVIEW → DONE`, plus `BLOCKED` from `IN_PROGRESS` or `IN_REVIEW` with automatic return to the prior state on unblock) and blocking-task checks before completion.
- **Server-Side Search, Filters, Sorting & Pagination:** Filter across all visible projects by text, project, status, assignee, priority, and overdue status; sort by due date, priority, or last update.
- **Bulk Actions & CSV Export:** Apply status, assignee, or due-date updates across multiple tasks with per-task success/failure reporting, and export filtered tasks to CSV.
- **Immutable Audit History & Comments:** Append-only task timeline recording creation, field changes, assignments, unassignments, and comments.
- **Dashboard & Overdue Alerts:** Headline KPIs, status/assignee breakdowns (including `0`-task members), 8-week completion trend, and dismissible overdue alerts that automatically resurface if a task's due date changes.

---

## Local Development Setup

### Prerequisites

- Node.js 20+
- Docker Desktop (for local PostgreSQL)

### 1. Start PostgreSQL & Configure Backend

```bash
cd backend
docker compose up -d
npm install
```

Create `backend/.env`:

```env
DATABASE_URL="postgresql://postgres:taskflow_dev_password@localhost:5433/taskflow?schema=public"
JWT_SECRET="replace_with_a_long_random_secret"
PORT=5000
CORS_ORIGIN="http://localhost:5173"

MANAGER_NAME="TaskFlow Manager"
MANAGER_EMAIL="manager@taskflow.dev"
MANAGER_PASSWORD="ManagerDev123!"
```

Run migrations, seed the initial manager, and start the API:

```bash
npx prisma migrate deploy
npm run seed:manager
npm run dev
```

### 2. Configure & Start Frontend

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL="http://localhost:5000/api"
```

Start the Vite dev server:

```bash
npm run dev
```

Open `http://localhost:5173`.

---

## Documentation

- [SUBMISSION.md](SUBMISSION.md) — Live URLs, demo credentials, and deployment notes
- [docs/architecture.md](docs/architecture.md) — System components, runtime topology, and request lifecycle
- [docs/schema.md](docs/schema.md) — Database tables, relationships, constraints, and scaling notes
- [docs/plan.md](docs/plan.md) — Session plan, build order, and scope decisions
- [docs/decisions.md](docs/decisions.md) — Architecture Decision Records (ADRs)
- [docs/ai-prompts.md](docs/ai-prompts.md) — AI prompts and iterations used during development
