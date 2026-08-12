# Prompts Log — Arbisoft Internship 2026

## Week 1 — Frontend Fundamentals

### Day 1 — Aug 10, 2026

---

#### Prompt 1: Project scaffold + shared layout + routing

**Prompt used:**
Context: I'm building a small multi-route frontend app as part of a structured learning
exercise. This needs to be production-quality, clean code — I'll be reviewed on code
quality, not just functionality.

Stack: Next.js 14+ (App Router), TypeScript, Tailwind CSS.

Task: Scaffold a new Next.js + TypeScript project with the following:
1. Initialize the project with TypeScript, ESLint, and Tailwind CSS enabled from create-next-app.
2. Set up a clean folder structure: /app, /components, /lib, /types.
3. Create a shared layout (app/layout.tsx) with a persistent navbar (3 routes: Home,
   About, Contact), active-link highlighting, consistent Tailwind spacing/typography.
4. Create 3 route pages: / (hero), /about (static content), /contact (shell only, no
   form yet).
5. Use TypeScript strictly — no `any` types, proper prop typing.
6. Keep components small and single-responsibility (Navbar, Layout, PageContainer separate).

Do this step by step: show the plan before generating code, explain structural decisions.

**What it generated:**
- Next.js + TS project with App Router, strict TS config (added `noUncheckedIndexedAccess`,
  `noImplicitReturns`, `noFallthroughCasesInSwitch` beyond default strict mode)
- `components/navbar.tsx` (client component, uses `usePathname` for active-link logic)
- `components/page-container.tsx` (shared layout wrapper)
- `lib/navigation.ts` + `types/navigation.ts` (single source of truth for nav links, typed)
- 3 route pages using `PageContainer`

**Review notes:**
- Accepted the structure as-is — the server/client component split (Navbar isolated as
  the only client component) was a good call I wouldn't have specified explicitly, and
  it minimizes client JS.
- Manually verified: ran the dev server, clicked all 3 routes, confirmed active-link
  highlighting works correctly (including exact-match on `/` vs nested-path matching
  on other routes).

---

#### Prompt 2: Add Prettier (gap found in review)

**Correction context:** After Prompt 1, I checked whether Prettier was configured
alongside ESLint (the spec required both). It was ESLint-only — Prettier was missing.

**Prompt used:**
"Is Prettier configured, or just ESLint? If not, add Prettier with sensible defaults
(semi, singleQuote, trailingComma) and confirm it's integrated with ESLint."

**What it generated:**
- Added `prettier` + `eslint-config-prettier` as devDependencies
- `.prettierrc` (semi: true, singleQuote: true, trailingComma: "all")
- `.prettierignore`
- `npm run format` / `npm run format:check` scripts
- Placed `eslint-config-prettier/flat` last in ESLint config so ESLint and Prettier
  don't conflict on formatting rules

**Review notes:**
- This was a real gap — the AI's first pass covered ESLint but silently skipped Prettier
  even though both were requested. Caught it by explicitly checking against the spec
  rather than trusting the "lint ✓" summary at face value.
- Verified `npm run lint` and `npm run format:check` both pass clean after the fix.

---

#### Prompt 3: Beyond-scope additions — metadata + custom 404

**Prompt used:**
"Add proper per-page metadata (title + description) for all 3 routes using Next.js
App Router's metadata API. Add a custom 404 page (app/not-found.tsx) using the existing
PageContainer/Navbar for visual consistency instead of the default Next.js 404 screen."

**What it generated:**
- Root layout uses a title template (`%s | Week 1`) with per-page metadata exports
  (Home, About, Contact)
- `app/not-found.tsx` using existing `PageContainer`, inherits Navbar from root layout

**Review notes:**
- Not part of the original Week 1 spec — added deliberately to go beyond the minimum
  checklist and demonstrate attention to UX details (SEO metadata, graceful 404 handling).
- Manually tested: confirmed tab titles change per page, hit an invalid URL to confirm
  the custom 404 renders instead of the Next.js default.

---

#### Housekeeping
- Deleted `AGENTS.md` / `CLAUDE.md` (create-next-app AI helper files, not needed in repo).
- Added root-level `.gitignore` to exclude the source PDF and OS/editor junk, since the
  git root sits above the `week-1/` project folder.


  ### Day 2 — Aug 11, 2026

---

#### Prompt 4: Contact form with validation (react-hook-form + zod)

**Prompt used:**
Context: Continuing the Next.js + TypeScript project from Day 1 (scaffold, routing,
layout, Prettier all done). Now building the contact form with proper validation and
adding unit test coverage. This is being reviewed for code quality and testing
discipline, not just working functionality.

Task, step by step:
1. On the /contact page, build a controlled form with fields: name, email, message,
   using react-hook-form + zod, inline validation errors, disabled submit while invalid,
   mock success state on valid submit.
2. Set up Vitest + React Testing Library (not yet configured).
3. Write 3 unit tests: fields render, empty-submit shows validation errors, valid
   submit shows success — following testing-library best practices (user-facing
   behavior, not implementation details).

Show the plan before generating code, explain validation schema and testing approach.

**What it generated:**
- `lib/schemas/contact.ts` — Zod schema (`name`, `email`, `message`, required-before-format
  on email), type inferred via `z.infer`
- `components/contact-form.tsx` — client component, RHF + zodResolver, `mode: 'onChange'`,
  submit disabled while `!isValid || isSubmitting`, mock async delay + success state
- `app/contact/page.tsx` — stays a server component, renders `<ContactForm />`
- Vitest + RTL config (`vitest.config.mts`, `vitest.setup.ts`), 3 tests in
  `components/contact-form.test.tsx`

**Review notes:**
- Before landing on the final approach, the AI visibly went back and forth on how to
  test the "empty-submit shows errors" case given the submit button is disabled while
  invalid — it considered several workarounds (changing validation mode, making the
  button always clickable, etc.) before settling on using `fireEvent.submit` directly
  on the form to trigger validation, which still respects the disabled-button UX
  requirement while testing the right behavior.
- I read through this reasoning rather than just accepting "tests passing" — the final
  approach is sound: it tests user-facing behavior (visible error text, disabled state)
  without weakening the actual product requirement (submit stays disabled on invalid
  input).
- Manually verified in-browser: empty submit shows all 3 errors + disabled button,
  invalid email shows correct message, valid submit shows success state after delay.
- Skimmed the generated test file to confirm it queries by accessible role/label text,
  not implementation details (matches what was asked).
- `npm test`, `npm run lint`, `npm run format:check` all pass clean.
