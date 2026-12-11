# Architecture Decision Record (ADR) Log

> This living document captures **what** engineering decisions were made while building the Event Ticket Booking System, **why** each choice was selected, and the trade-offs considered. Every new phase appends or updates relevant decisions here.

---

## ADR-001: Full-Stack TypeScript (Node 24 + Express 5 + React 19 + Tailwind CSS v4 + Vitest)

- **Status:** Accepted (Phase 0)
- **Context:** The assessment allows Node.js/TypeScript (Express/NestJS), Python (Django/FastAPI), or Ruby (Rails) for the backend, and requires HTML5, CSS3, Tailwind, and React for the frontend. On this workstation, Node.js `v24.22.1`, npm `11.19.1`, and Git `2.56.0` are installed, whereas Python/Ruby/Docker are not.
- **Decision:** Use **TypeScript** end-to-end with **Express 5** on the backend, **React 19 + Vite + Tailwind CSS v4 (`@tailwindcss/vite`)** on the frontend, and **Vitest + Supertest + React Testing Library** for testing.
- **Why:**
  - Single language across backend, frontend, and test suites minimizes friction and prevents type mismatches.
  - Express 5 natively forwards rejected promises from `async` route handlers to our centralized error handler without manual `try/catch` boilerplate.
  - Vitest runs TypeScript tests natively and fast with V8 coverage reporting.

---

## ADR-002: Prisma ORM v6 with Persistent SQLite (Local/CI) and PostgreSQL Cloud Portability

- **Status:** Accepted (Phase 0)
- **Context:** The assessment explicitly forbids in-memory databases and requires a real persistent database. Prisma v7 introduces driver adapters (`@prisma/adapter-better-sqlite3`) that rely on native C++ `node-gyp` compilation, which frequently fails on Windows with Node 24.
- **Decision:** Use **Prisma ORM v6** with file-based **SQLite** (`file:./dev.db`) locally and in CI, keeping the schema compatible with PostgreSQL for cloud deployment.
- **Why:**
  - Satisfies the persistent database requirement with zero external database installation or native C++ build errors.
  - Gives strict type-safe queries, database-level unique constraints (`@unique`), foreign keys, and atomic transactions.

---

## ADR-003: Clean Layered Architecture & SOLID Dependency Inversion

- **Status:** Accepted (Phase 1)
- **Context:** Incubyte evaluates clean code, SOLID principles, and maintainability—and technical rounds often involve extending this codebase live while pair programming.
- **Decision:** Separate backend responsibilities into explicit layers:
  - `routes/` → `middlewares/` → `controllers/` (HTTP only)
  - `services/` (business rules)
  - `domain/` (interfaces, types, custom `AppError` hierarchy)
  - `repositories/` & `infrastructure/` (Prisma, bcrypt, JWT, clock)
  - `app.ts` (composition root injecting dependencies)
- **Why:**
  - **SRP:** Controllers stay thin; business rules live only in services; persistence lives only in repositories.
  - **DIP & LSP:** Services depend on interfaces (`IUserRepository`, `IPasswordHasher`, `ITokenService`, `IClock`) rather than concrete Prisma or `Date.now()`, enabling fast, isolated unit tests alongside real SQLite integration tests.

---

## ADR-004: Isolated SQLite Test Database (`test.db`) via Vitest Global Setup & `IClock` Abstraction

- **Status:** Accepted (Phase 1)
- **Context:** Running integration tests directly against `dev.db` risks wiping local developer/seed data, and calling `new Date()` directly inside services makes time-boundary tests flaky.
- **Decision:**
  1. Configure `tests/global-setup.ts` in Vitest to push the Prisma schema to an isolated `file:./test.db` once before tests run, with `fileParallelism: false` to avoid SQLite write-lock contention.
  2. Inject an `IClock` (`now(): Date`) abstraction into services (`SystemClock` in production, `FixedClock` in unit tests).
- **Why:**
  - Keeps development data safe while running real SQLite queries in integration tests.
  - Guarantees deterministic, non-flaky testing for upcoming/past event checks and cancellation deadlines.

---

## ADR-005: Secure Auth, Generic Login Errors & Admin Role Provisioning

- **Status:** Accepted (Phase 1)
- **Context:** The system has regular `USER` accounts and privileged `ADMIN` accounts. Allowing any public signup payload to set `role: "ADMIN"` would create a privilege-escalation vulnerability.
- **Decision:**
  - `POST /api/auth/register` normalizes emails to trimmed lowercase, hashes passwords with `bcryptjs`, always defaults new accounts to `USER`, and only grants `ADMIN` when a valid server-side `ADMIN_INVITE_CODE` is provided (returning `403` on an invalid invite code). An idempotent seed script will also provision a documented Admin account for easy evaluation.
  - `POST /api/auth/login` always returns a generic `401 Invalid email or password` regardless of whether the email or password failed.
  - JWT payloads carry `{ sub, email, name, role }`, and `passwordHash` is stripped via `toPublicUser()` before sending any response.
- **Why:** Prevents privilege escalation and email enumeration while remaining simple to test and evaluate.

---

## ADR-006: Centralized Zod Validation Middleware & `AppError` Error-Mapping Middleware

- **Status:** Accepted (Phase 1)
- **Context:** Repeating `schema.safeParse(...)` and `try/catch` error formatting across controllers duplicates logic and violates Open/Closed and Single Responsibility principles.
- **Decision:**
  - Extracted `validateBody(schema)` and `validateQuery(schema)` into `src/middlewares/validate.middleware.ts`, storing validated query parameters on `req.validatedQuery` (compatible with Express 5's read-only `req.query` getter).
  - Extracted `errorHandler` into `src/middlewares/error.middleware.ts` to map `AppError` subclasses (`ValidationError` 400, `UnauthorizedError` 401, `ForbiddenError` 403, `NotFoundError` 404, `ConflictError` 409), `ZodError` (400), Prisma `P2002` unique constraint conflicts (409), and malformed JSON `SyntaxError` (400) uniformly.
- **Why:** Adding new endpoints or domain errors requires zero error-mapping changes in controllers.

---

## ADR-007: Event Code & Category Normalization and Cross-DB Case-Insensitive Search

- **Status:** Accepted (Phase 2)
- **Context:** The specification enforces globally unique `eventCode` values and supports searching events by `name`, `venue`, and `category`. Additionally, Prisma's `mode: 'insensitive'` string filter works on PostgreSQL but is not supported on SQLite.
- **Decision:**
  - Normalize `eventCode` to trimmed uppercase (e.g., `evt-001` → `EVT-001`) and `category` to trimmed lowercase (`Concert` → `concert`) on create, update, and search.
  - Execute date-range, price-range, upcoming cutoff, and category predicates in SQL via `buildEventSearchWhere()`, and perform portable case-insensitive substring matching for `name` and `venue` in `matchesEventTextFilters()`.
- **Why:** Prevents case-only duplicate event codes (`evt-1` vs `EVT-1`), keeps search behavior 100% identical across SQLite (local/CI) and PostgreSQL (production), and cleanly isolates query logic in `event-query.builder.ts`.

---

## ADR-008: Upcoming Events Filtering via Injectable `IClock` and Optional `includePast`

- **Status:** Accepted (Phase 2)
- **Context:** `GET /api/events` and `GET /api/events/search` must return upcoming events (`dateTime > now`), while Admin dashboards often need visibility into past events for auditing or cleanup.
- **Decision:** `EventService` uses the injected `IClock.now()` boundary by default (`dateTime > now`) and accepts an optional `?includePast=true` flag for full event listings.
- **Why:** Keeps upcoming discovery strict for attendees, gives admins full lifecycle visibility when explicitly requested, and allows unit/integration tests to freeze time deterministically.

---

## ADR-009: Express Route Ordering (`/api/events/search` Before `/:id`) and Atomic Seat Increments

- **Status:** Accepted (Phase 2)
- **Context:** In Express routers, parameterized routes like `/:id` match any single path segment if registered before static paths, and concurrent `add-seats` calls could lose updates if implemented as read-then-write.
- **Decision:**
  - Mount `GET /api/events/search` before all `/:id` routes in `src/routes/event.routes.ts`.
  - Implement `addSeats` using Prisma's atomic `{ increment: seats }` update after validating whole integers $\ge 1$.
  - Round `ticketPrice` through integer-cent math in `src/domain/money.ts`.
- **Why:** Prevents route shadowing bugs, eliminates lost-update races on seat replenishment, and prevents floating-point rounding drift in currency values.
