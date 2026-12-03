# TaskFlow — Submission

## Links

- **Live Application (Frontend):** https://taskflow-lemon-nine.vercel.app/login
- **Backend API:** https://taskflow-backend-f06l.onrender.com/api/health
- **Public GitHub Repository:** https://github.com/apurva-sri/taskflow-project-management

---

## Hosting & Cold-Start Note

- **Database:** Supabase (PostgreSQL 17, Session pooler)
- **Backend:** Render (Free Tier Web Service)
- **Frontend:** Vercel

> **Note:** The backend runs on Render's free tier, which sleeps after periods of inactivity. The first request (such as logging in) after idle time may take **30–60 seconds** while the service wakes up. Subsequent requests respond normally.

---

## Demo Credentials

Both `MANAGER` and `MEMBER` accounts sign in through the **same** login page (`/login`, `POST /api/auth/login`). Role-based permissions are enforced on the server via JWT authentication and role/membership middleware.

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **MANAGER** | TaskFlow Manager | `manager@taskflow.dev` | `ManagerDev123!` |
| **MEMBER** | Elise Zakaria | `elise@taskflow.com` | `elise12345` |

---

## Account & Manager Creation Flow

- **Shared Login (`POST /api/auth/login`):** Both managers and members authenticate through the same endpoint.
- **Public Member Registration (`POST /api/auth/register`):** Available on `/register` (via the `"New user? Register"` link on `/login`). New accounts created here always receive the `MEMBER` role.
- **Manager Creation (`POST /api/users/managers`):** Kept as a separate, **manager-only** endpoint (`authenticate` + `authorizeRoles("MANAGER")`) to prevent privilege escalation.
  - The initial manager is provisioned with `npm run seed:manager` (`backend/scripts/seed-manager.js`).
  - Once signed in as a `MANAGER`, you can create additional managers from the **Members** page (`/members` → **Add Manager** button), which calls `POST /api/users/managers` and assigns `role: "MANAGER"`.

---

## Documentation

All design and engineering records are under `docs/`:

- [docs/architecture.md](docs/architecture.md) — System components, runtime topology, end-to-end request flow, and deliberate omissions.
- [docs/schema.md](docs/schema.md) — Tables, relationships, DB vs. application constraints, denormalizations, and scaling bottlenecks.
- [docs/plan.md](docs/plan.md) — Session breakdown, build order, estimates vs. actuals, and scope cuts.
- [docs/decisions.md](docs/decisions.md) — Architecture Decision Records (including the manager creation reversal).
- [docs/ai-prompts.md](docs/ai-prompts.md) — AI prompts used during development and corrections made.
