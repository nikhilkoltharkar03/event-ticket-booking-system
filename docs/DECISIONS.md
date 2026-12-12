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

---

## ADR-010: Atomic Conditional Database Transactions for Race-Condition-Free Booking & Cancellation

- **Status:** Accepted (Phase 3)
- **Context:** Naive read-check-then-update logic allows concurrent requests to oversell the last remaining tickets or double-restore seats during rapid double-cancellation clicks.
- **Decision:** Execute both booking seat decrement and cancellation seat restoration inside `prisma.$transaction(...)` using conditional `updateMany` guards:
  - Booking: `updateMany({ where: { id: eventId, seatsAvailable: { gte: tickets } }, data: { seatsAvailable: { decrement: tickets } } })` — throws `ConflictError (409)` if `count === 0`.
  - Cancellation: `updateMany({ where: { id: bookingId, status: 'confirmed' }, data: { status: 'cancelled' } })` — throws `ConflictError (409)` if `count === 0`, and only increments `seatsAvailable` when `count === 1`.
- **Why:** Guarantees database-level atomicity so seat inventory never drops below zero and seats are never refunded twice under concurrent load (verified via `Promise.all` integration tests).

---

## ADR-011: Integer-Cent Monetary Calculations & Booking-Time Price Snapshots

- **Status:** Accepted (Phase 3)
- **Context:** JavaScript IEEE-754 floating-point multiplication causes drift (e.g., `19.99 * 3 === 59.970000000000006`), and the specification requires `totalPrice` to reflect the ticket price **at the time of booking**.
- **Decision:** Compute `totalPrice` via integer-cent arithmetic in `calculateTotalPrice()` and persist it directly on the `Booking` record.
- **Why:** Prevents floating-point rounding bugs and ensures historical receipts remain immutable even if an Admin edits the event's ticket price later.

---

## ADR-012: Strict Creator-Only Cancellation Ownership

- **Status:** Accepted (Phase 3)
- **Context:** The specification states: *"Only the user who made a booking can cancel it, and only before the event starts."*
- **Decision:** Enforce `booking.userId === authenticatedUserId` strictly in `BookingService.cancelBooking` without an Admin bypass, returning `403 Forbidden` for any other user (including Admins) and `400 ValidationError` once `event.dateTime <= clock.now()`.
- **Why:** Honors the exact domain rule and ensures Admins cannot accidentally or unilaterally cancel an attendee's confirmed booking.

---

## ADR-013: Idempotent Database Seeding & Demo Scenarios

- **Status:** Accepted (Phase 4)
- **Context:** Reviewers and developers need an effortless, repeatable way to spin up the app with realistic demo accounts (Admin and User) and events covering upcoming, low-seat, sold-out, and past-event states—without creating duplicate records if the seed command is run multiple times.
- **Decision:** Implement `backend/prisma/seed.ts` using `prisma.user.upsert` (keyed by unique `email`) and `prisma.event.upsert` (keyed by unique `eventCode`), computing event dates dynamically relative to the current date (`daysFromNow`).
- **Why:**
  - Running `npm run seed` multiple times stays 100% idempotent.
  - Relative dates ensure demo events never silently expire between grading dates, while one seeded past event (`THT-2026-07`) explicitly demonstrates upcoming-only filtering on `GET /api/events`.

---

## ADR-014: Box Office Editorial Frontend Architecture (React 19, Tailwind CSS v4 & RTL TDD)

- **Status:** Accepted (Phase 5)
- **Context:** The assessment requires an appealing, responsive React + Tailwind CSS SPA, and we explicitly designed `docs/DESIGN.md` to avoid generic AI-generated UI clutter (rainbow gradients, emoji icons, heavy shadows).
- **Decision:**
  - Build a clean React 19 + TypeScript + Vite SPA styled with Tailwind CSS v4 (`@tailwindcss/vite`) following the **Box Office Editorial** palette (`#FAF9F6` warm paper, `#FFFFFF` cards, `#E6E2D8` hairlines, `#18181B` ink, `#C2410C` terracotta accents) and `lucide-react` stroke icons.
  - Centralize HTTP calls in `src/api/*` with `ApiError` normalization and share integer-cent `calculateTotalPrice()` logic with the backend so live checkout previews always match server calculations.
  - Drive frontend UI behavior with Vitest + React Testing Library component tests written test-first (`auth.test.tsx`, `events-dashboard.test.tsx`, `bookings.test.tsx`, `admin.test.tsx`).
- **Why:** Keeps UI state predictable, matches backend business rules (including disabled states and price math), and guarantees responsive, high-contrast readability across mobile and desktop viewports.

---

## ADR-015: Cloud Deployment Architecture (Vercel + Render + Neon PostgreSQL)

- **Status:** Accepted (Deployment Prep)
- **Context:** Free-tier Node web hosts such as Render use ephemeral local filesystems that reset SQLite files on restarts, while Render's free PostgreSQL expires after 30 days and Supabase free projects pause after 7 days of inactivity.
- **Decision:** Deploy the frontend SPA on **Vercel** (with `frontend/vercel.json` SPA rewrites), the Express API on **Render** (`render.yaml` with `CORS_ORIGIN` restriction), and persistent database storage on **Neon** (serverless PostgreSQL using `backend/prisma/schema.postgres.prisma`), keeping SQLite for zero-setup local dev and CI. Update `seed.ts` upserts to `update: {}` so startup seeding never overwrites live bookings or seat counts.
- **Why:** Prevents data loss across restarts, avoids database expiration during hiring reviews, and preserves clean zero-config local/CI execution.
