# EventHub: Event Management & Registration Platform

Organizations sign up, create events, design a public landing page without code, build a custom registration form, set free ticket categories with seat limits, publish to a readable public URL, and manage every participant from a dashboard.

| | |
|---|---|
| **Live app** | [_add Vercel URL after deploying_ ](https://book-it-green.vercel.app/)|
| **API** | [_add Render URL after deploying_](https://eventhub-api-vihz.onrender.com) |
| **Demo video** | _add Loom / YouTube link_ ( could not record because of time limit and i was facing lot of internet connection issues. Pls wait for 30 sec on first api hit as i am using render free tier. |

### Test credentials (created by `npm run seed`)

| Role | Email | Password |
|---|---|---|
| Organization (owns the demo event) | `demo@techfest.dev` | `Demo@1234` |
| Second organization (for isolation checks) | `other@club.dev` | `Other@1234` |
| Platform admin (`/admin/login`) | `admin@eventhub.dev` | `Admin@1234` |

Fully built public page: **`/event/techfest-2027`**

---

## Contents
1. [Tech stack and why](#tech-stack-and-why)
2. [Architecture](#architecture)
3. [Database schema](#database-schema)
4. [Running locally](#running-locally)
5. [Features](#features)
6. [Security](#security)
7. [API overview](#api-overview)
8. [Tests](#tests)
9. [Deployment](#deployment)
10. [Assumptions](#assumptions)
11. [Skipped features and known issues](#skipped-features-and-known-issues)

---

## Tech stack and why

| Layer | Choice | Why |
|---|---|---|
| Frontend | **Next.js 15 (App Router) + TypeScript + Tailwind CSS 4** | Public event pages are server-rendered for fast first load and link previews (Open Graph). The dashboard uses client components with TanStack Query for caching, loading and error states. |
| Forms | **react-hook-form + zod** | The same zod rules run in the browser and on the server (see [shared validation](#the-shared-validation-module)). |
| Backend | **Node.js + Express 5 + TypeScript** | An explicit middleware chain (`requireOrg → loadOwnedEvent → validate → controller → service`) that is easy to read and reason about. Express 5 forwards errors from async handlers automatically. |
| Database | **PostgreSQL + Prisma 6** | The data is relational (organization → events → tickets → registrations) and needs **transactions** for seat counting. Postgres **JSONB** stores flexible parts (section content, answer snapshots) without a table per section type. Prisma gives typed queries and versioned migrations, and the schema file documents the model. |
| File storage | **Cloudinary** (local-disk fallback) | Free hosting platforms wipe their disk on redeploy. Without Cloudinary keys, images are saved to `backend/uploads` so local setup needs no account. |
| Email | **Resend** (Nodemailer/SMTP fallback) | An HTTPS API, so delivery isn't affected by hosts that throttle outbound raw SMTP (this bit Render's free tier in practice). Without any mail config, emails are logged instead of sent, so registration still works. |
| Extras | dnd-kit (drag-and-drop), Recharts (chart), qrcode + pdfkit (tickets), Vitest + Supertest (tests) | |

## Architecture

```mermaid
flowchart LR
  B[Browser] -->|pages| N[Next.js frontend]
  B -->|"/api/* and /uploads/* (same origin)"| N
  N -->|"rewrite proxy + SSR fetch"| E[Express API]
  E --> P[(PostgreSQL)]
  E --> C[Cloudinary]
  E --> M[Resend]
```

* **`frontend/`** contains only UI and routes. **`backend/`** owns all data and business rules.
* The browser only talks to the Next.js origin. Next.js **rewrites `/api/*` to Express**, so the auth cookie is first-party even when the frontend (Vercel) and API (Render) are on different domains. This avoids third-party-cookie blocking and CORS issues.
* Backend layering: `routes/` (URL + middleware) → `controllers/` (HTTP in/out) → `services/` (Prisma + business logic). Each layer stays small.

```
backend/
  prisma/schema.prisma, prisma/seed.ts, prisma/migrations/
  src/config        env validation (zod), Prisma client
  src/middleware    auth, loadOwnedEvent (tenant isolation), validate, upload, rate limits, error handler
  src/validation    zod schemas; shared/ is copied to the frontend
  src/services      auth, events, landing page, form, tickets, registration, dashboard, admin, mail, PDF
  src/controllers, src/routes
  tests/            unit + integration tests
frontend/src/
  app/(auth)        login, signup
  app/(app)         dashboard, events, event wizard, per-event tabs (overview, details, landing page, form, tickets, participants)
  app/event/[slug]  public landing page (SSR) + confirmation page
  app/preview/[id]  full-screen preview before publishing
  app/admin         admin login + panel
  components/landing   EventLandingPage renderer, sections, dynamic form fields
  components/builder   sortable list, section editors, field editor, previews
  lib/validation    copy of backend/src/validation/shared
```

### The shared validation module
`backend/src/validation/shared/` contains:
* `buildFormSchema(fields)`: turns an organizer's form definition into a zod schema (required/optional, email, phone, number range, text length, allowed options, date).
* `getRegistrationState(event, tickets)`: one function that decides whether registration is open, and why not (not published, closed, not started, ended, sold out, cancelled).
* The landing page schema (a zod discriminated union per section type), enums and regex patterns.

`npm run sync:shared` (in `frontend/`) copies it to `frontend/src/lib/validation/`. As a result, **the public form validates with exactly the rules the API enforces**, and the API always validates again.

### One renderer for the landing page
`<EventLandingPage>` renders the builder's live preview, the full preview and the public page, so the preview is exactly what goes live. It uses CSS container queries, which makes the builder's "mobile" preview reflow like a real phone.

## Database schema

```mermaid
erDiagram
  Organization ||--o{ Event : owns
  Event ||--|| LandingPage : has
  LandingPage ||--o{ LandingSection : "ordered sections"
  Event ||--o{ FormField : "ordered fields"
  Event ||--o{ TicketCategory : offers
  Event ||--o{ Registration : receives
  TicketCategory ||--o{ Registration : "chosen by"

  Organization {
    uuid id PK
    string name
    string email UK
    string phone
    string passwordHash
    string logoUrl
    bool isActive
  }
  Admin {
    uuid id PK
    string email UK
    string passwordHash
  }
  Event {
    uuid id PK
    uuid organizationId FK
    string slug UK
    string name
    enum category
    timestamptz startsAt
    timestamptz endsAt
    enum mode
    enum status "DRAFT | PUBLISHED | CANCELLED"
    bool registrationsClosed
    int maxCapacity
    int registeredCount
    timestamptz registrationOpensAt
    timestamptz registrationClosesAt
    bool isTakenDown
  }
  LandingPage {
    uuid id PK
    uuid eventId FK,UK
    enum template "CLASSIC | MODERN"
    jsonb theme
    string heroHeading
    string[] highlights
  }
  LandingSection {
    uuid id PK
    uuid landingPageId FK
    enum type
    string title
    int position
    bool isVisible
    jsonb content
  }
  FormField {
    uuid id PK
    uuid eventId FK
    string key "unique per event"
    string label
    enum type
    bool required
    string[] options
    jsonb validation
    bool isSystem
    int position
  }
  TicketCategory {
    uuid id PK
    uuid eventId FK
    string name "unique per event"
    int capacity
    int registeredCount
    bool isActive
  }
  Registration {
    uuid id PK
    string code UK
    uuid eventId FK
    uuid ticketCategoryId FK
    string attendeeName
    string attendeeEmail "unique per event"
    string attendeePhone
    jsonb answers
    timestamptz createdAt
  }
```

Design notes:
* **Seat counters** (`Event.registeredCount`, `TicketCategory.registeredCount`) are claimed inside a transaction with *conditional* increments (`UPDATE … WHERE registeredCount < capacity`). If two people race for the last seat, the second update matches 0 rows and its transaction rolls back, so **seats can never be oversold**. A test fires 20 parallel registrations at a 5-seat ticket and expects exactly 5 to succeed.
* **Answer snapshots:** `Registration.answers` stores `[{fieldId, key, label, type, value}]`. Editing or deleting a form field later never corrupts past registrations or the CSV export.
* **Indexed attendee columns:** name, email and phone are copied out of the answers into columns, which makes search, de-duplication (`@@unique([eventId, attendeeEmail])`) and the confirmation email simple and indexed.
* **JSONB section content** keeps the schema small while staying safe: each section type's shape is validated by zod before it is saved.
* Indexes: `(organizationId, startsAt)` for dashboards, `(eventId, createdAt)` for participant lists and charts, and `(landingPageId, position)` / `(eventId, position)` for ordered lists.
* Deleting an event cascades to its page, form, tickets and registrations. Deleting a ticket category that has registrations is blocked (turn it off instead).

## Running locally

### Option A: Docker (one command)
Requirements: Docker Desktop.
```bash
docker compose up --build                     # Postgres + API (port 4000) + web (port 3000)
docker compose exec backend npm run seed      # demo data and test accounts
```
Open http://localhost:3000. Uploads are stored in a Docker volume and emails are logged to the backend container's output. To use Cloudinary or real email, create `backend/.env` from `backend/.env.example` with those keys; compose loads it.

### Option B: Manual
Requirements: Node 20+, PostgreSQL 14+.
```bash
# 1. API
cd backend
cp .env.example .env            # set DATABASE_URL and JWT_SECRET (Cloudinary / SMTP optional)
npm install
npx prisma migrate deploy       # create tables
npm run seed                    # demo data
npm run dev                     # http://localhost:4000

# 2. Web (new terminal)
cd frontend
cp .env.example .env.local      # BACKEND_URL=http://localhost:4000
npm install
npm run dev                     # http://localhost:3000
```

### Environment variables
`backend/.env.example` documents every variable. They are validated at startup, so the server refuses to boot when one is missing or invalid.

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | Postgres connection string |
| `JWT_SECRET` | yes | At least 32 characters; signs session tokens |
| `FRONTEND_URL` | yes | Used in emails, QR codes and local upload URLs |
| `CORS_ORIGINS` | | Allowed browser origins (only used if the API is called directly) |
| `CLOUDINARY_*` | | Image storage; falls back to local disk |
| `RESEND_API_KEY`, `MAIL_FROM` | | [Resend](https://resend.com) API key (preferred); `SMTP_*` is a Nodemailer/Gmail fallback; falls back to logging with neither set |
| `TEST_DATABASE_URL` | for tests | A separate database for `npm test` |

`frontend/.env.example`: `BACKEND_URL`, the API base URL for the proxy and server-side rendering.

## Features

Status of every module in the brief:

| # | Module | Status | Where to look |
|---|---|---|---|
| 1 | Org registration & auth | ✅ Sign-up with logo, login, logout, per-org dashboard. **Server-enforced** ownership on every event route | `middleware/auth.ts`, `middleware/loadOwnedEvent.ts` |
| 2 | Org dashboard | ✅ Total / active events, total registrations, upcoming & past tabs, recent registrations, "Create event" | `app/(app)/dashboard` |
| 3 | Event creation | ✅ **6-step wizard** (basics → date & venue → organizer → media → tickets → review). Online / in-person / hybrid. Banner, logo, **gallery images and promo video** (bonus) | `app/(app)/events/new` |
| 4 | Landing page builder | ✅ **Two templates** (bonus), hero heading, subheading and highlights, 9 section types (About, Schedule, Speakers, Sponsors, Venue, FAQ, Contact, Gallery, Custom), add / remove / hide / **drag-and-drop** (bonus) + up/down reorder, color presets + custom colors, fonts, button style, live desktop/mobile preview, full-screen preview | `app/(app)/events/[id]/page-builder` |
| 5 | Form builder | ✅ Add / remove / reorder fields, required toggle, all 9 field types, options for dropdown / radio / checkbox, one-click presets (college, year, company, …), **min/max length and number range rules** (bonus), live "test validation" preview | `app/(app)/events/[id]/form-builder` |
| 6 | Tickets & capacity | ✅ Multiple categories, per-category seats, event-wide cap, registration window, remaining seats on the public page, automatic close when sold out or past the end date | `services/ticket.service.ts`, `registrationState.ts` |
| 7 | Publishing & public link | ✅ Readable unique slug (`/event/techfest-2027`, editable), public SSR page, publish / unpublish / close & reopen registrations | `app/event/[slug]` |
| 8 | Participant registration | ✅ All answers saved, unique registration ID (`EVT-XXXXXXXX`), chosen ticket stored, confirmation page, confirmation email with **PDF ticket + QR code** (bonus) | `services/registration.service.ts` |
| 9 | Event management | ✅ Stats per event and per ticket, **registrations-over-time chart** (bonus), participant table with search (name / email / phone / ID), ticket & date filters, pagination, details drawer, CSV export, edit / publish / close / cancel / delete | `app/(app)/events/[id]/*` |
| 10 | Admin panel (bonus) | ✅ Separate login, all organizations & events, platform totals, activate / deactivate organizations, take down / restore events with a reason | `app/admin` |
| 11 | UI/UX | ✅ Responsive (mobile sidebar drawer, table → cards), client + server validation, skeleton loaders, empty states, toasts, inline field errors, unsaved-changes warning | |
| | Tests (bonus) | ✅ 13 tests: validation units + API integration (auth, isolation, concurrency) | `backend/tests` |

## Security

* **Passwords:** bcrypt with cost 12. Login compares against a dummy hash for unknown emails, so response timing doesn't reveal which accounts exist.
* **Sessions:** a JWT in an **httpOnly, SameSite=Lax, Secure (in production)** cookie. JavaScript can't read it. The organization is reloaded on every request, so deactivation takes effect immediately.
* **Tenant isolation:** every `/events/:id/*` route runs `loadOwnedEvent`, which queries `WHERE id = :id AND organizationId = :currentOrg`. Another organization's event returns **404** (not 403), so its IDs can't even be confirmed. Registration lookups are scoped by that verified event ID. Integration tests cover read, update, delete, participant list and export.
* **Input validation:** every body is parsed by zod on the server. Unknown keys are stripped, sizes are capped and section content is validated per type. Uploads accept only images up to 5 MB. Errors share one JSON shape.
* **Other:** `helmet` headers, rate limits on login/signup and public registration, CSV-formula-injection escaping in exports, HTML-escaped email templates, environment variables validated at startup, and no secrets in Git (only `.env.example` files are committed).
* The public API never exposes private data: the meeting link only goes to registered attendees by email.

## API overview
Base path `/api/v1`. Every error has the shape `{ "error": { "code", "message", "details?" } }`.

| Area | Endpoints |
|---|---|
| Auth | `POST /auth/signup` (multipart), `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Dashboard / uploads | `GET /org/dashboard`, `POST /uploads/image` |
| Events | `GET/POST /events`, `GET/PATCH/DELETE /events/:id`, `POST /events/:id/{publish,unpublish,close-registrations,reopen-registrations,cancel}`, `GET /events/:id/stats` |
| Builders | `GET/PUT /events/:id/landing`, `GET/PUT /events/:id/form`, `GET/PUT /events/:id/tickets` |
| Participants | `GET /events/:id/registrations?search&ticketCategoryId&from&to&page&pageSize`, `GET /events/:id/registrations/:regId`, `GET /events/:id/registrations/export.csv` |
| Public | `GET /public/events/:slug`, `POST /public/events/:slug/register`, `GET /public/registrations/:code`, `GET /public/registrations/:code/ticket.pdf` |
| Admin | `POST /admin/login`, `GET /admin/stats`, `GET /admin/organizations`, `PATCH /admin/organizations/:id`, `GET /admin/events`, `PATCH /admin/events/:id/takedown` |

The builders save the whole ordered list with `PUT` in one transaction. This keeps the API small and makes reordering trivial: the order of the array is the display order.

## Tests
```bash
cd backend
createdb eventhub_test           # once; set TEST_DATABASE_URL in backend/.env
npm test
```
Covers: dynamic form validation (formats, ranges, options, required and optional handling, stripping unknown keys), registration-state rules, bcrypt hashing and the httpOnly cookie, 401 without a session, **cross-organization 404s**, server-side rejection of invalid answers, duplicate-email protection, hiding unpublished events, and **20 concurrent registrations for 5 seats → exactly 5 succeed**.

## Deployment
* **Database: Neon.** Create a project and copy the pooled connection string.
* **API: Render.** "New → Blueprint" uses `render.yaml` (root dir `backend`, build `npm ci --include=dev && npm run build`, start `npm run start:prod`, which applies migrations). Set `DATABASE_URL`, `FRONTEND_URL` / `CORS_ORIGINS` (the Vercel URL), the Cloudinary keys, and `RESEND_API_KEY`. The free plan has no shell, so to seed, set `SEED_TOKEN` and `POST /api/v1/ops/seed` with header `x-seed-token: <value>` once.
* **Web: Vercel.** Import the repo with root directory `frontend` and set `BACKEND_URL` to the Render URL. Rewrites are evaluated at build time, so redeploy after changing it.

## Assumptions
* Registration is per person: one ticket per registration and **one registration per email per event**.
* Every form must contain **Full name** and **Email**. They are locked as required because search, de-duplication and the confirmation email depend on them. Phone is added by default but can be removed.
* All event times are entered and displayed in **IST (Asia/Kolkata)**. A timezone column exists for future use.
* Saving the landing page on a published event updates the live page immediately. Use the live preview or full preview before saving. There is no separate draft version of a published page.
* **Close registrations** keeps the page public but disables the form. **Unpublish** hides the page. **Cancel** keeps the page with a "cancelled" banner and closes registrations permanently. **Delete** removes the event and all its registrations after a confirmation dialog.
* Ticket capacities may add up to more than the event's maximum: registration stops at whichever limit is hit first.
* Anyone with a registration code can open its confirmation page or ticket. The 8-character code from a 32-symbol alphabet acts like an unguessable booking reference.
* An admin taking an event down unpublishes it, and the organizer sees the reason. Only the admin can restore it.
* The organization and admin sessions share one cookie, so a browser is logged in as one of them at a time.

## Skipped features and known issues
* **Skipped:** file-upload form fields (bonus), password reset and email verification, attendee self-cancellation, waitlists, and check-in scanning of the QR code (the QR code links to the ticket page).
* The map embed uses Google's keyless embed URL; some browsers or ad blockers may block it. The "Open in Google Maps" link always works.
* Rate limits are kept in memory, which is fine for a single instance. Multiple instances would need a shared store such as Redis.
* The free Render plan sleeps when idle, so the first request after a while can take about 30–50 seconds. A scheduled GitHub Actions job (`.github/workflows/keep-alive.yml`) pings `/health` every 10 minutes to keep it warm.
* Without `RESEND_API_KEY` (or `SMTP_*`) set, confirmation emails are only logged on the server.
* The deployed instance uses Resend's sandbox sender (`onboarding@resend.dev`) with no domain verified, so Resend only delivers to the account owner's own address, not to arbitrary attendee emails (it never fails the registration itself — see `sendConfirmationEmail` in `registration.service.ts`). Verifying a real domain in Resend removes this limit.
