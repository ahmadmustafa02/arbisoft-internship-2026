# Week 1 — Frontend Fundamentals

A small, production-minded Next.js app built for the **Arbisoft Internship Program 2026** (Web track).  
Three routes, a shared layout, a validated contact form with a real API route, toast notifications via Context, and a focused Vitest suite.

---

## Stack

| Layer     | Choice                          |
| --------- | ------------------------------- |
| Framework | Next.js (App Router) + React 19 |
| Language  | TypeScript (strict)             |
| Styling   | Tailwind CSS                    |
| Forms     | react-hook-form + Zod           |
| Testing   | Vitest + React Testing Library  |
| ORM       | Prisma 7 + SQLite               |
| Auth      | JWT (jose) + bcryptjs + Role RBAC |

---

## What's inside

- **3 routes** — Home, About, Contact — with a persistent navbar and active-link highlighting
- **Shared layout** — `Navbar` + `PageContainer`, clean folder structure (`app`, `components`, `lib`, `types`)
- **Contact form** — client validation, disabled submit while invalid, loading / success / error states
- **API route** — `POST /api/contact` re-validates with the same Zod schema (client + server stay in sync)
- **Toast Context** — global success/error toasts without prop-drilling
- **Custom 404** + per-page metadata
- **11 unit tests** covering render, validation, API success/error, loading, and edge cases

---

## Quick start

```bash
cd week-1
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

| Script                 | What it does               |
| ---------------------- | -------------------------- |
| `npm run dev`          | Start the dev server       |
| `npm run build`        | Production build           |
| `npm start`            | Serve the production build |
| `npm run lint`         | ESLint                     |
| `npm run format`       | Prettier write             |
| `npm run format:check` | Prettier check             |
| `npm test`               | Run the mocked unit suite    |
| `npm run test:watch`     | Vitest watch mode            |
| `npm run test:integration` | Real Prisma + SQLite DB tests |
| `npm run db:migrate`       | Apply Prisma migrations       |
| `npm run db:seed`          | Seed demo USER + ADMIN        |

Copy `.env.example` → `.env` and set `JWT_SECRET` (min 16 chars) before running auth endpoints.

### Demo seed accounts (local only — not real secrets)

| Email | Password | Role |
| ----- | -------- | ---- |
| `user@arbisoft.com` | `UserPass123!` | USER |
| `admin@arbisoft.com` | `AdminPass123!` | ADMIN |

### Auth quick check

```bash
# Login as USER
curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"user@arbisoft.com\",\"password\":\"UserPass123!\"}"

# Authenticated list (replace TOKEN)
curl -s http://localhost:3000/api/applications \
  -H "Authorization: Bearer TOKEN"

# ADMIN-only cross-user list
curl -s "http://localhost:3000/api/applications?all=true" \
  -H "Authorization: Bearer ADMIN_TOKEN"
```

- Missing/invalid Bearer token → **401**
- USER calling `?all=true` → **403**
- ADMIN calling `?all=true` → **200** (all users' applications)

---

## Project structure

```text
week-1/
├── app/
│   ├── layout.tsx          # Root layout + Providers
│   ├── page.tsx            # Home
│   ├── about/page.tsx
│   ├── contact/page.tsx
│   ├── not-found.tsx
│   └── api/contact/route.ts
├── components/
│   ├── navbar.tsx
│   ├── page-container.tsx
│   ├── contact-form.tsx
│   ├── contact-form.test.tsx
│   ├── toast-context.tsx
│   └── providers.tsx
├── lib/
│   ├── navigation.ts
│   ├── schemas/contact.ts  # Shared Zod schema + limits
│   └── api/contact.ts      # fetch helper
└── types/
    └── navigation.ts
```

---

## Contact form — how it works

```text
ContactForm
  → Zod validates (trim, required, email, max lengths)
  → POST /api/contact  (same schema on the server)
  → success UI + toast   |   error UI + toast
```

**Try these in the UI**

| Input                                  | Expected                                  |
| -------------------------------------- | ----------------------------------------- |
| Empty / whitespace-only fields         | `"… is required"` errors, submit disabled |
| `test@`, `@test.com`, `test @test.com` | `"Invalid email"`                         |
| Message over 1000 characters           | Max-length error                          |
| Email containing `fail@`               | Simulated `502` + error banner + toast    |
| Valid name, email, message             | Success state + toast                     |

Shared limits live in `lib/schemas/contact.ts` (`CONTACT_LIMITS`) so client and Route Handler never drift.

---

## Testing

```bash
npm test                 # Mocked unit / route tests (fast; no real DB)
npm run test:integration # Prisma against prisma/test.db (migrate + truncate)
```

- **Unit suite** — Vitest + RTL; Prisma and HTTP are mocked. Covers UI behavior and handler logic.
- **Integration suite** — Hits a separate SQLite file (`prisma/test.db`, gitignored). Proves find-or-create company, interview relation, cascade delete, and status-transition rules against the real schema. Never uses `dev.db`.

---

## Design choices worth noting

1. **Navbar is the only client island for routing** — pages stay Server Components where possible.
2. **One Zod schema, two consumers** — form + API route, so validation rules can't diverge.
3. **Toast via Context** — intentional Week 1 exercise of lifting state beyond local `useState`.
4. **Strict TypeScript** — `strict`, `noUncheckedIndexedAccess`, `noImplicitReturns`, and friends.

---

## Prompts log

AI-assisted work for this internship is documented in the repo-root [`prompts.md`](../prompts.md).

---

Built as part of Arbisoft Internship Program 2026 · Phase 1 · Week 1
