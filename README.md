# EventHub — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built from scratch using strict **Test-Driven Development (Red → Green → Refactor)**, **SOLID** architecture, persistent **SQLite / PostgreSQL (Prisma ORM)** storage, and a clean **"Box Office Editorial"** React + Tailwind CSS v4 Single-Page Application.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?logo=vercel&logoColor=white)](https://event-ticket-booking-system-eta.vercel.app)
[![CI Verification](https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?logo=githubactions&logoColor=white)](.github/workflows/ci.yml)
[![Tests](https://img.shields.io/badge/Tests-75%20Passing%20(63%20Backend%20%2B%2012%20Frontend)-166534)](docs/test-report.md)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?logo=typescript&logoColor=white)](backend/tsconfig.json)

### Live Deployment
- **Frontend SPA (Vercel):** https://event-ticket-booking-system-eta.vercel.app
- **Backend API Health (Render + Neon PostgreSQL):** https://event-ticket-booking-system-2hpa.onrender.com/api/health
- **Note:** The backend runs on Render's free tier, so the very first request after 15 minutes of inactivity may take ~30–50 seconds to wake up.

---

## Key Engineering Highlights

- **Strict Red → Green → Refactor TDD History:** Every feature slice begins with failing unit/integration tests (`test:`), followed by minimal passing code (`feat:`) and purposeful structural cleanup (`refactor:`).
- **SOLID Layered Backend:** Thin controllers (`controllers/`) delegate to pure domain services (`services/`) depending only on domain interfaces (`domain/interfaces.ts`), wired at the composition root (`src/app.ts`).
- **Concurrency-Safe Atomic Transactions:** Seat reservations and booking cancellations execute inside `prisma.$transaction(...)` with conditional `updateMany` guards (`seatsAvailable >= tickets` and `status = 'confirmed'`)—verified by `Promise.all` race-condition integration tests.
- **Exact Integer-Cent Currency Math:** Ticket totals use integer-cent arithmetic (`calculateTotalPrice`) to eliminate IEEE-754 floating-point drift (e.g., `$19.99 × 3 = $59.97`), and snapshot `totalPrice` at booking time so later event price updates never alter past receipts.
- **Deterministic Time (`IClock`):** Services depend on an injected clock interface (`SystemClock` in runtime, `FixedClock`/`MutableClock` in tests) for 100% deterministic boundary testing of past events and cancellation cutoffs.
- **Box Office Editorial UI (`docs/DESIGN.md`):** Calm warm-paper aesthetic (`#FAF9F6`), `1px` hairlines, `lucide-react` stroke icons, disabled unbookable states (`Sold Out` / `Started`), horizontal ticket-stub bookings, and role-protected Admin Studio.
- **Automated CI Pipeline:** GitHub Actions (`.github/workflows/ci.yml`) runs Prisma generation, TypeScript checks, backend tests + V8 coverage, frontend RTL tests, and production builds on every push.

---

## Architecture

```mermaid
flowchart LR
  subgraph Frontend["Frontend SPA (React 19 + TypeScript + Tailwind CSS v4)"]
    UI["Pages & Modals (Events, Book Modal, My Bookings, Admin Studio)"]
    API_CLIENT["Typed Fetch Client + Bearer JWT"]
    UI --> API_CLIENT
  end

  subgraph Backend["Backend REST API (Express 5 + TypeScript)"]
    ROUTES["Routes & Middlewares (JWT Auth, Admin Guard, Zod Validation)"]
    CTRL["Thin Controllers"]
    SVC["Domain Services (AuthService, EventService, BookingService)"]
    DOMAIN["Domain Layer (Interfaces, AppError Hierarchy, IClock, Money Math)"]
    REPO["Prisma Repositories (Atomic Transactions)"]
    ROUTES --> CTRL --> SVC --> DOMAIN
    SVC --> REPO
  end

  DB[("Persistent Database (SQLite local/CI | PostgreSQL ready)")]

  API_CLIENT -- "HTTP JSON + Bearer JWT" --> ROUTES
  REPO --> DB
```

### Supporting Documentation
- [Architecture Decision Records (`docs/DECISIONS.md`)](docs/DECISIONS.md) — ADR-001 through ADR-015 explaining every technical choice and trade-off.
- [Frontend Design System (`docs/DESIGN.md`)](docs/DESIGN.md) — Box Office Editorial palette, typography, and component specs.
- [Automated Test & Coverage Report (`docs/test-report.md`)](docs/test-report.md) — Full suite breakdown and V8 coverage table.

---

## Tech Stack

- **Backend:** Node.js 24, TypeScript, Express 5, Prisma ORM v6, SQLite (local/CI) / PostgreSQL-ready, Zod, bcryptjs, jsonwebtoken, Vitest, Supertest, `@vitest/coverage-v8`.
- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7, `lucide-react`, Vitest, `jsdom`, `@testing-library/react`.

---

## REST API Endpoints

| Method & Endpoint | Access | Behavior & Enforced Rules |
| :--- | :--- | :--- |
| `GET /api/health` | Public | Health check (`200 { status: "ok" }`). |
| `POST /api/auth/register` | Public | Normalizes email lowercase, hashes password, rejects duplicates (`409`), returns JWT + safe user (`USER` default; `ADMIN` only with valid `ADMIN_INVITE_CODE`). |
| `POST /api/auth/login` | Public | Verifies credentials (`401` generic error on failure), returns JWT + user. |
| `GET /api/auth/me` | Protected | Returns authenticated user profile. |
| `POST /api/events` | Protected + **Admin** | Creates event with normalized unique `eventCode` (`409` on duplicate). |
| `GET /api/events` | Protected | Lists upcoming events (`dateTime > now`) sorted chronologically (`?includePast=true` optional for Admin). |
| `GET /api/events/search` | Protected | Filters upcoming events by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`. |
| `PUT /api/events/:id` | Protected + **Admin** | Updates event fields while enforcing unique `eventCode` (`409` on collision with another event). |
| `DELETE /api/events/:id` | Protected + **Admin** | Deletes event and cascades bookings cleanly. |
| `POST /api/events/:id/add-seats` | Protected + **Admin** | Atomically increments `seatsAvailable` for whole integers $\ge 1$. |
| `POST /api/events/:id/book` | Protected | Whole integer $\ge 1$, rejects past/started events (`400`) and insufficient seats (`409`), atomically decrements seats, snapshots `totalPrice`. |
| `GET /api/bookings/me` | Protected | Returns only the logged-in user's bookings (newest first) with event details. |
| `POST /api/bookings/:id/cancel` | Protected | Booking creator **only** (`403` for other users & non-creator Admins), before event start (`400`), no double-cancel (`409`), atomically restores seats. |

---

## Local Setup & Running Instructions

### Prerequisites
- Node.js `v20+` (developed on `v24.22.1`) and `npm`

### 1. Clone & Configure Backend
```bash
git clone https://github.com/nikhilkoltharkar03/event-ticket-booking-system.git
cd event-ticket-booking-system

cd backend
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
npx prisma generate
npx prisma db push
npm run seed
npm run dev            # Runs API on http://localhost:4000
```

### 2. Configure & Run Frontend (in a second terminal)
```bash
cd frontend
npm install
cp .env.example .env   # Optional; Vite proxies /api to http://localhost:4000 by default
npm run dev            # Runs SPA on http://localhost:5173
```

### Seeded Evaluator Accounts
| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@eventhub.dev` | `Admin@123` |
| **User** | `user@eventhub.dev` | `User@123` |

*(You can also click **Demo User** or **Demo Admin** on the Login page to auto-fill these credentials.)*

---

## Screenshots

### 1. Sign In (with Evaluator Quick-Fill)
![Login Page](docs/screenshots/01-login.png)

### 2. Upcoming Events Dashboard (Search, Filters, Low-Seat & Sold-Out States)
![Events Dashboard](docs/screenshots/02-events-dashboard.png)

### 3. Book Tickets Modal (Quantity Stepper & Live Total Preview)
![Book Tickets Modal](docs/screenshots/03-book-modal.png)

### 4. My Bookings (Box-Office Ticket Stubs & Self-Service Cancellation)
![My Bookings](docs/screenshots/04-my-bookings.png)

### 5. Admin Studio (KPI Strip, Past Events Toggle, CRUD & Add Seats)
![Admin Studio](docs/screenshots/05-admin-studio.png)

---

## Running Tests & Coverage

```bash
# From repository root — run all backend and frontend tests
npm test

# Backend tests + V8 coverage report
npm run test:backend:coverage

# Frontend component tests
npm run test:frontend

# Typecheck & build both workspaces
npm run typecheck:backend && npm run typecheck:frontend
npm run build
```

- **Backend:** **10 test files, 63 tests passing** (unit + SQLite integration + concurrency race tests)
- **Frontend:** **6 test files, 12 tests passing** (Vitest + React Testing Library)
- See full breakdown in [`docs/test-report.md`](docs/test-report.md).

---

## Deployment (Vercel + Render + Neon PostgreSQL)

Production deployment configs are included so the app can run permanently on free cloud tiers without SQLite ephemeral filesystem resets:

1. **Database ([Neon](https://neon.tech)):** Create a PostgreSQL database and copy the pooled `DATABASE_URL`.
2. **Backend ([Render](https://render.com)):** Connect this repo using [`render.yaml`](render.yaml) (Root Directory: `backend`, Build: `npm ci --include=dev && npm run build:prod`, Start: `npm run start:prod`) and set `DATABASE_URL` + `CORS_ORIGIN`.
3. **Frontend ([Vercel](https://vercel.com)):** Import this repo with Root Directory `frontend` (SPA routing configured via [`frontend/vercel.json`](frontend/vercel.json)) and set `VITE_API_URL` to your Render URL.

---

## My AI Usage

### AI Tools Used
1. **Antigravity (Google Gemini)** — Primary AI engineering assistant used inside the workspace for architectural planning, incremental TDD execution, refactoring, browser E2E verification, and documentation.
2. **Context7 MCP** — Used during technical planning to fetch up-to-date documentation for Express 5 async error handling, Prisma ORM SQLite/PostgreSQL setup, Tailwind CSS v4 (`@tailwindcss/vite`), and Vitest V8 coverage.

### How AI Was Used
- **Planning & Architectural Decisions:** Collaborated with Antigravity to compare Prisma v6 vs. v7 on Windows + Node 24, design a SOLID layered backend (`controllers → services → domain interfaces → repositories`), and establish an anti-AI-slop design specification (`docs/DESIGN.md`) after reviewing an initial HTML prototype. Every key decision and trade-off was logged in `docs/DECISIONS.md`.
- **Disciplined TDD Workflow (`Red → Green → Refactor`):** Instead of generating the application in one pass, I steered Antigravity phase-by-phase (Phases 0 through 6). For every domain slice (Auth, Events & Search, Bookings & Cancellation, and Frontend views), we wrote failing unit/integration tests first, verified the **Red** failure, implemented minimal code to reach **Green**, and extracted shared helpers (Zod validation middleware, centralized `errorHandler`, `event-query.builder.ts`, integer-cent `money.ts`, and DTO mappers) in **Refactor** commits.
- **Edge-Case Hardening:** Used AI pairing to write explicit `Promise.all` concurrency race tests (preventing seat overselling and double cancellations), `IClock` time-boundary tests, and booking-time price snapshot verification.
- **UI Prototyping & Browser E2E Verification:** Built an interactive HTML prototype first to evaluate UX, refined it into the **Box Office Editorial** design system, and used Antigravity's Chrome DevTools subagent to verify all 6 User & Admin flows live and capture screenshots.

### Reflection on AI Impact
- **Speed without sacrificing craft:** AI accelerated boilerplate scaffolding, Zod schema authoring, and thorough test-case generation, allowing me to spend my focus on domain invariants, transaction safety, clean architecture, and UX clarity.
- **Human steering remained essential:** When reviewing the first UI prototype, I rejected generic SaaS gradients/emojis and pushed for a restrained editorial design (`docs/DESIGN.md`). Enforcing strict phase gates and inspecting every commit diff ensured I understood every module and could confidently extend or defend any part of the system.
- **Full Transparency:** Complete, unedited, unsummarized session history is preserved in [`prompts/antigravity-session-1.jsonl`](prompts/antigravity-session-1.jsonl), and every AI-assisted commit carries the `Co-authored-by:` trailer.
