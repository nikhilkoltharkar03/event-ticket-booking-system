# Automated Test & Coverage Report

> **Last Updated:** Editorial Landing & Full-Stack Verification Complete — Backend 63/63 + Frontend 12/12

---

## Backend Test Suite (`backend/npm run test:coverage`)

- **Runner:** Vitest `v3.2.7` (`@vitest/coverage-v8`)
- **Database:** Isolated persistent SQLite test database (`file:./test.db`) initialized via `tests/global-setup.ts`
- **Result:** **10 test files passed (10/10)** | **63 tests passed (63/63)** | **0 failed** | **0 skipped**

### Suite Breakdown

| Suite File | Type | Tests Passed | Scope Covered |
| :--- | :--- | :---: | :--- |
| `tests/unit/auth.service.test.ts` | Unit | 8 | Registration, lowercase normalization, duplicate rejection, invite-code RBAC, login |
| `tests/unit/auth.middleware.test.ts` | Unit | 7 | Bearer JWT extraction, error propagation, `requireAdmin` RBAC guard |
| `tests/unit/event.service.test.ts` | Unit | 8 | Event creation, code uniqueness, upcoming clock filter, multi-search, updates, add-seats |
| `tests/unit/booking.service.test.ts` | Unit | 8 | Ticket validation, past-event guard, exact price math, owner-only cancel, double-cancel |
| `tests/unit/error.middleware.test.ts` | Unit | 5 | `AppError`, `ZodError`, Prisma `P2002` conflict, malformed JSON `SyntaxError`, 500 fallback |
| `tests/unit/money.test.ts` | Unit | 2 | IEEE-754 safe currency rounding and integer-cent ticket totals |
| `tests/integration/health.test.ts` | Integration | 1 | `GET /api/health` smoke check |
| `tests/integration/auth.test.ts` | Integration | 7 | `/api/auth/register`, `/login`, `/me` against SQLite |
| `tests/integration/events.test.ts` | Integration | 9 | `/api/events` CRUD, RBAC, `/search`, `/add-seats` against SQLite |
| `tests/integration/bookings.test.ts` | Integration | 8 | `/book`, `/me`, `/cancel`, price snapshots, cascade delete, `Promise.all` concurrency races |

### V8 Coverage Summary (Backend `src/**/*.ts`)

> Note: `All files` includes `src/domain/interfaces.ts` (82 lines of pure TypeScript interfaces with zero runtime code, reported as 0% by V8).

| Module / Layer | % Stmts | % Branch | % Funcs | % Lines |
| :--- | :---: | :---: | :---: | :---: |
| **All files** | **88.61%** | **90.07%** | **96.70%** | **88.61%** |
| `src/app.ts` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/services` | 98.17% | 96.34% | 100.00% | 98.17% |
| `src/repositories` | 98.57% | 98.14% | 96.00% | 98.57% |
| `src/routes` | 100.00% | 100.00% | 100.00% | 100.00% |
| `src/middlewares` | 93.45% | 87.80% | 100.00% | 93.45% |
| `src/controllers` | 91.83% | 84.37% | 100.00% | 91.83% |
| `src/validators` | 100.00% | 70.00% | 100.00% | 100.00% |
| `src/infrastructure` | 88.67% | 87.50% | 87.50% | 88.67% |

---

## Frontend Test Suite (`frontend/npm test`)

- **Runner:** Vitest `v3.2.7` + `jsdom` + `@testing-library/react`
- **Result:** **6 test files passed (6/6)** | **12 tests passed (12/12)** | **0 failed** | **0 skipped**

### Suite Breakdown

| Suite File | Type | Tests Passed | Scope Covered |
| :--- | :--- | :---: | :--- |
| `tests/auth.test.tsx` | Component (RTL) | 2 | Demo credential quick-fill, login error alert, register password validation & submit |
| `tests/events-dashboard.test.tsx` | Component (RTL) | 3 | Disabled `Book` states (sold-out/started), category/search filter dispatch, `BookTicketModal` total price & seat decrement |
| `tests/bookings.test.tsx` | Component (RTL) | 1 | Conditional `Cancel Booking` button (only confirmed upcoming) & two-step confirmation cancel |
| `tests/admin.test.tsx` | Component (RTL) | 1 | `Include Past Events` toggle, create event modal, `+50` add-seats preset, inline delete confirmation |
| `tests/navbar.test.tsx` | Component (RTL) | 2 | Role-scoped nav links (`USER` vs `ADMIN`) and `Sign Out` logout trigger |
| `tests/landing.test.tsx` | Component (RTL) | 3 | Unauthenticated editorial landing view (no protected API call), 1-click demo login + error alert, authenticated HomeRoute dashboard render |
