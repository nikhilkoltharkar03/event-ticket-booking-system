# EventHub Frontend Design System (`DESIGN.md`)

> **Aesthetic Direction:** **Box Office Editorial** — warm archival paper, crisp 1px hairlines, disciplined typography, and tactile physical-ticket structure inspired by **Luma**, **Resident Advisor**, and classic print box-office passes. Designed intentionally to feel hand-crafted, calm, and trustworthy—with zero generic "AI-generated SaaS" visual clutter.

---

## 1. Design Philosophy: Anti-AI-Slop Standards

Most AI-generated interfaces fail visually for predictable reasons: noisy purple-to-cyan gradients, emoji icons (`📍`, `🕒`), bloated marketing banners on functional apps, heavy drop shadows, and generic card-inside-card boxes. We explicitly ban those patterns here.

| Avoid ("AI Slop") | What We Build Instead ("Box Office Editorial") |
| :--- | :--- |
| Purple / violet / fuchsia / cyan gradients on every card | Warm alabaster paper (`#FAF9F6`), crisp white surfaces (`#FFFFFF`), charcoal ink (`#18181B`), and restrained terracotta accents (`#C2410C`) |
| Emojis (`📍`, `🕒`, `🎟️`) in UI controls | Consistent `1.75px`-stroke vector icons from **`lucide-react`** |
| Bloated hero marketing copy & numbered feature lists on login | Focused, distraction-free auth card with clear validation & evaluator demo shortcuts |
| Heavy `shadow-xl` / `shadow-2xl` glowing cards | Flat `1px solid #E6E2D8` hairline borders with subtle hover border darkening (`#D4CFC3`) |
| Decorative pulsing dots & fake "live analytics" fluff | Real-time seat counts, clear status semantics, and honest empty/loading states |

---

## 2. Color Palette & Semantic Tokens

### Surface & Ink Tokens
| Token | Hex | Usage |
| :--- | :--- | :--- |
| **Page Canvas** | `#FAF9F6` | Warm alabaster background across all views |
| **Card / Surface** | `#FFFFFF` | Event cards, ticket stubs, modals, and tables |
| **Input / Well** | `#F4F2EC` | Warm stone inputs, filter wells, and ticket stub footers |
| **Border (Default)** | `#E6E2D8` | Crisp 1px hairlines separating sections and cards |
| **Border (Hover / Focus)** | `#D4CFC3` | Card hover border & active input outlines |
| **Primary Ink** | `#18181B` | Headings, primary copy, prices, and solid primary CTA buttons |
| **Secondary Ink** | `#57534E` | Venue names, subtitles, and secondary labels |
| **Muted Ink** | `#78716C` | Timestamps, helper captions, and disabled copy |
| **Brand Accent** | `#C2410C` | Deep terracotta (hover `#9A3412`, tint `#FFF7ED`) — used sparingly for calendar month labels, active nav indicator, and focus highlights |

### Semantic Status Pills (High-Contrast, Muted Tints)
| State | Text | Background | Border |
| :--- | :--- | :--- | :--- |
| **Available / Confirmed** | `#166534` | `#F0FDF4` | `#BBF7D0` |
| **Low Capacity ($\le 5$ seats)** | `#92400E` | `#FFFBEB` | `#FDE68A` |
| **Sold Out / Cancelled / Error** | `#991B1B` | `#FEF2F2` | `#FECACA` |
| **Past / Inactive** | `#57534E` | `#F5F5F4` | `#E7E5E4` |

---

## 3. Typography & Numerical Discipline

- **Primary UI & Display Font:** Humanist geometric/editorial sans (`Plus Jakarta Sans` / `Inter` with clean system sans fallback). Headings use `tracking-tight` (`-0.02em`) and `font-semibold` / `font-bold`.
- **Technical & Monetary Font:** Monospace (`JetBrains Mono` / `ui-monospace`) with `tabular-nums` for `eventCode` (`CONC-2026-01`), ticket prices (`$49.99`), and seat counts so columns and totals align cleanly without layout jitter.

| Role | Size & Weight | Example |
| :--- | :--- | :--- |
| **Page Title (`H1`)** | `28px–30px` (`text-2xl sm:text-3xl`), `font-bold`, `tracking-tight` | `Upcoming Events` |
| **Section / Modal Title** | `18px–20px` (`text-lg`), `font-semibold` | `Book Tickets` |
| **Event Card Title** | `18px` (`text-lg`), `font-semibold`, `leading-snug` | `Software Craftsmanship Summit` |
| **Body & Form Inputs** | `14px` (`text-sm`), `leading-relaxed` | Descriptions, labels, button text |
| **Metadata / Codes / Badges** | `12px` (`text-xs`) **minimum everywhere** | `CONF-2026-02`, `Only 4 left`, timestamps |

---

## 4. Iconography & Motion

- **Icon Library:** **`lucide-react`** exclusively (`Ticket`, `Calendar`, `Clock`, `MapPin`, `Search`, `SlidersHorizontal`, `Plus`, `Minus`, `Pencil`, `Trash2`, `LogOut`, `Music`, `Mic2`, `Trophy`, `Drama`, `CheckCircle2`, `AlertCircle`, `X`).
- **Stroke & Alignment:** `size={16}` for inline metadata/buttons and `size={18}` for navigation/headers, `strokeWidth={1.75}`.
- **Motion Discipline:** Subtle `150ms ease` transitions for button background, border darkening, and modal backdrop appearance. No bouncy scale tricks or gratuitous animations.

---

## 5. Screen-by-Screen Specifications

### 5.1 Global Top Navbar
- Height `64px` (`h-16`), sticky top on `#FAF9F6/90` with `backdrop-blur-sm` and `border-b border-[#E6E2D8]`.
- **Left:** Minimal terracotta `Ticket` mark + bold `EventHub` wordmark.
- **Center/Left Nav:** Flat links (`Events`, `My Bookings`, and `Admin` strictly when `user.role === 'ADMIN'`). Active route uses bold ink + subtle terracotta bottom indicator or warm-stone pill.
- **Right:** Signed-in user name/role badge + crisp `Sign Out` button with `LogOut` icon.

### 5.2 Auth Pages (`/login`, `/register`)
- Centered single-column editorial card (`max-w-md`) on `#FAF9F6`—no fake marketing split-panel fluff.
- Clear field labels, inline client/server validation alerts, password visibility toggle or clear minimum-length hint, and loading button state (`Signing in...`).
- On `/login`, a clean, understated **"Evaluator Quick-Fill"** row (`Demo User` / `Demo Admin`) fills the seeded credentials cleanly without cluttering the primary form.

### 5.3 Upcoming Events Dashboard (`/`)
- **Compact Editorial Header:** Title (`Upcoming Events`), short 1-line subtitle, and clean hairline-separated stats (`6 upcoming · 539 seats open`).
- **Unified Filter Bar:**
  - Row 1: Category tabs (`All`, `Concert`, `Conference`, `Sports`, `Theatre`) + mobile `"Filters"` toggle.
  - Row 2 (collapsible on mobile, grid on `sm:+`): `Name`, `Venue`, `Min Price`, `Max Price`, `From Date`, `To Date`, and `"Clear"` reset button.
  - Filters trigger live debounced/submit queries to `GET /api/events/search` (and `GET /api/events` when empty).
- **Event Cards (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5`):**
  - **No colored gradient header banners.** Instead, each card opens with a crisp top metadata row:
    - Left: Small editorial **Date Block** (`DEC` in `#C2410C` uppercase `12px` + `19` in `#18181B` bold) next to the monospace `eventCode` (`CONC-2026-01`).
    - Right: Category pill with matching `lucide-react` icon (`Music`, `Mic2`, `Trophy`, `Drama`).
  - **Body:** Event title (`H2`), `MapPin` venue line, `Clock` full date/time line, and semantic seat availability badge (`150 seats available`, `Only 4 seats left`, or `Sold Out`).
  - **Footer (`border-t border-[#E6E2D8]`):** Formatted ticket price (`$49.99`) in `tabular-nums` on the left; solid charcoal `Book` button (`bg-[#18181B] text-white`) on the right.
  - **Disabled State:** Clearly disabled (`disabled` attribute + muted stone styling + label `"Sold Out"` or `"Started"`) whenever `seatsAvailable === 0` or `dateTime <= now`.

### 5.4 Book Tickets Modal
- Triggered by clicking `Book` on an event card; closes on `Escape`, close button, or backdrop click.
- Displays event title, venue, date/time, and remaining seats.
- Quantity selector (`-` / `+` stepper plus direct whole-number guard `1..seatsAvailable`).
- Live integer-cent total price line (`$49.99 × 3 tickets = $149.97`).
- Displays exact API errors inline (e.g., if seats sold out concurrently) and refreshes event availability immediately on `201` success with a toast confirmation.

### 5.5 My Bookings Page (`/bookings`)
- Renders each booking as a horizontal **Box-Office Ticket Stub** (`md:grid-cols-12`):
  - **Left 8 cols (Event Details):** Monospace `eventCode` + category, status pill (`Confirmed` / `Cancelled`), event title, `MapPin` venue, `Calendar` event date/time, and `"Booked on ..."` timestamp.
  - **Right 4 cols (Ticket Stub separated by `border-dashed border-[#E6E2D8]`):** Ticket count (`3 tickets`), exact `totalPrice` paid at booking time (`$149.97`), and action slot:
    - Shows `"Cancel Booking"` **only** when `status === 'confirmed'` and `event.dateTime > now`.
    - Clicking `"Cancel Booking"` reveals an inline two-step `"Confirm Cancel"` / `"Keep"` safeguard to prevent accidental clicks.
    - Non-cancellable items show clear muted text (`"Seats returned to pool"` or `"Event already started"`).

### 5.6 Admin Studio (`/admin`)
- Guarded by `ProtectedRoute` (`role === 'ADMIN'`).
- **Top Summary Strip:** 4 clean numeric metrics (*Total Events*, *Upcoming*, *Open Seats*, *Sold Out*) separated by subtle vertical hairlines.
- **Toolbar:** `"Include Past Events"` toggle (`?includePast=true`) + `"+ New Event"` primary button.
- **Event Management List:** Crisp desktop table (collapsing cleanly into stacked cards below `md:`) with inline actions per row:
  - **`+ Seats`** → opens Add Seats modal with `+10`, `+25`, `+50` quick buttons and whole-integer validation.
  - **`Edit`** → opens Event Form modal pre-filled with existing values, surfacing duplicate `eventCode` `409` errors clearly inline.
  - **`Delete`** → inline confirm/modal safeguard calling `DELETE /api/events/:id`.

---

## 6. Accessibility, Responsiveness & UX States

- **Responsive Breakpoints:** Designed mobile-first (`360px`+) up to `max-w-7xl` desktop containers; zero horizontal page overflow.
- **Keyboard & Screen-Reader Semantics:** Landmark elements (`<header>`, `<nav>`, `<main>`), explicit `<label htmlFor>`, `role="dialog"` + `aria-modal="true"` on modals, `aria-disabled` / native `disabled` on unbookable buttons, and visible focus rings (`focus-visible:outline-2 focus-visible:outline-[#C2410C]`).
- **UX States:**
  - **Loading:** Warm-stone skeleton placeholders matching exact card dimensions (zero layout jump).
  - **Empty:** Clean dashed `#E6E2D8` frame with clear explanation and single CTA (`Clear filters` or `Browse upcoming events`).
  - **Error:** High-contrast crimson inline banner with clear recovery action (`Retry`).
  - **Toast Feedback:** Unobtrusive bottom-right confirmation banner auto-dismissing after 3.5 seconds.

---

## 7. Frontend TDD Verification Checklist (Phase 5)

Every core frontend flow will be covered by automated Vitest + React Testing Library tests:
1. Login & Registration form validation, submission, and error rendering.
2. Upcoming Events dashboard rendering and search/filter parameter dispatch.
3. Disabled `Book` button when event is sold out (`seatsAvailable === 0`) or already started (`dateTime <= now`).
4. Booking modal quantity bounds, live total price calculation, and seat decrement update.
5. `My Bookings` rendering with `Cancel` button shown **only** on cancellable bookings, plus cancellation flow.
6. Admin route guard (`USER` redirected) and Admin UI workflows (create event, edit event, delete event, add seats).
