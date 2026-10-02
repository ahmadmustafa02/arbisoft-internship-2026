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


### Day 3 — Aug 12, 2026 — Deepening Week 1 Topics

---

#### Prompt 5: Real HTTP integration + Context pattern (mentor-directed deepening)

**Context:** Mentor asked to deepen Week 1 concepts rather than move to Week 2. I 
reviewed my work against the doc's Topics list (not just the Assignment checklist, 
which was already fully complete) and identified one topic area not yet exercised: 
the contact form's submission was mocked (no real HTTP call), and state management 
topics (lifting state / Context) were untouched. Neither was required by the 
Assignment checklist, but both are listed under Week 1 Topics.

**Prompt used:**
Context: Continuing the Week 1 Next.js + TypeScript project. Core assignment checklist 
is done (routing, layout, form validation, lint, tests, prompts.md). My mentor asked me 
to deepen my understanding of Week 1 topics, and I identified two things
1. The contact form's submit is currently mocked (fake setTimeout) — no real HTTP 
   call or network error handling.
2. State management topics (lifting state, Context) are only partially exercised — 
   everything so far uses local component state.

Task, step by step:

1. Replace the mocked contact form submission with a real HTTP call:
   - Create a Next.js Route Handler at app/api/contact/route.ts that accepts a POST 
     request, validates the body with the same Zod schema (import from lib/schemas/contact.ts), 
     and returns a mock success response (simulate a small delay server-side too).
   - Update the contact form to POST to this route using fetch, instead of the fake 
     setTimeout.
   - Add proper states: loading (submit button shows pending state), success (existing 
     success UI), and error (show a clear error message if the request fails — also 
     simulate an error case I can trigger for testing, e.g. if email contains "fail@").

2. Add a small, genuine Context example to exercise lifting state / Context topics:
   - Create a simple ToastContext (components/toast-context.tsx or similar) that lets 
     any component trigger a toast notification.
   - Use it to show a toast when the contact form succeeds or fails, in addition to 
     the inline success/error UI.
   - Keep this scoped and simple — it should clearly demonstrate the Context pattern 
     (provider + hook), not be over-engineered.

3. Extend the test suite:
   - Add a test for the API error path (simulate a failed fetch, assert the error 
     message renders).
   - Add a test for the loading state (submit button shows pending state while the 
     request is in flight).
   - Keep total test count at 5+ (currently at 3).

Show me the plan before generating code. Explain how the Route Handler + fetch flow 
works and how the Context is wired in. Run lint, format check, and the full test suite 
after, confirm everything is clean.

**What it generated:**
- `app/api/contact/route.ts` — Next.js Route Handler, re-validates with the same Zod
  schema server-side (defense in depth), simulates a server delay, returns a 502 error
  when the email contains "fail@" for testable error handling
- `lib/api/contact.ts` — typed fetch wrapper with a custom `ContactApiError`
- Form updated to POST to the real API, with loading/success/error states
- `components/toast-context.tsx` — `ToastProvider` + `useToast` hook, wired via a
  `Providers` client wrapper in the root layout (keeps layout itself a server component)
- 2 new tests: API error path (mocked fetch rejection), loading state (deferred promise)
  — total 5/5 passing

**Review notes:**
- This was self-identified, not assigned directly — I cross-checked my work against
  the doc's Topics list (separate from the Assignment checklist, which was already
  fully complete) and identified an unexercised topic area after my mentor said to
  "deepen concepts" rather than move to Week 2.
- Manually verified both paths: valid submission (loading → success + toast) and the
  `fail@` error path (loading → inline error + error toast).
- Reviewed the Route Handler and Context implementation to confirm I understand the
  flow, not just that tests pass.
- `npm test`, `npm run lint`, `npm run format:check` all clean.


---

#### Prompt 6: Edge-case test coverage

**Prompt used:**
Context: Continuing the Week 1 Next.js project. The contact form now has 5 passing 
tests (render, validation, success, API error, loading). I want to strengthen edge-case 
coverage on the Zod validation to make the test suite more thorough.

Task: Add tests for the following edge cases on the contact form:
1. Whitespace-only input in each field (e.g., name = "   ") should be treated as 
   empty and show the "required" error, not pass validation.
2. Very long input (e.g., a 500+ character message) should be accepted without 
   breaking the UI or validation — confirm no unexpected truncation or errors, 
   unless a max length is intentionally desired (if so, add a reasonable max length 
   to the Zod schema, e.g. 1000 chars for message, and test that exceeding it shows 
   an error).
3. Malformed email edge cases beyond a simple missing "@" — e.g. "test@", "@test.com", 
   "test @test.com" (space) — confirm all correctly show "Invalid email".

If adding a max length to the schema, keep it consistent between client (Zod) and 
server (Route Handler re-validation) since both currently share the same schema.

Run the full test suite, lint, and format check after. Confirm everything passes.

**What it generated:**
- Shared `CONTACT_LIMITS` constants in `lib/schemas/contact.ts` (name: 100, email: 254,
  message: 1000) — kept client and server schema in sync since both import from the
  same file
- 6 new tests: whitespace-only fields, long-message acceptance, max-length rejection,
  and three malformed-email edge cases
- Total: 11/11 tests passing

**Review notes:**
- Deliberately pushed test coverage beyond the doc's stated minimum (3+) to cover
  realistic edge cases a user could actually trigger, not just the happy path.
- Verified the max-length limit is enforced identically on client (Zod) and server
  (Route Handler re-validation), since duplicating the constant would risk drift.
- `npm test`, `npm run lint`, `npm run format:check` all clean.


---


### Day 4 — Aug 13, 2026, Deepening Week 1 Topics

#### Prompt 7: Refactor to Redux Toolkit + RTK Query (mentor-suggested)

**Context:** Mentor suggested exploring Redux Toolkit and RTK Query. Refactored the 
contact form's API call (previously a manual fetch wrapper with hand-written 
loading/error state) to use RTK Query instead.

**Prompt used:**
Context: My Next.js + TypeScript project has a contact form that currently calls a 
real API route (app/api/contact/route.ts) using a manual fetch wrapper 
(lib/api/contact.ts) with hand-written loading/error/success state via useState. My 
mentor suggested exploring Redux Toolkit and RTK Query, so I want to refactor this 
API call to use RTK Query instead — replacing the manual fetch/state logic, not 
rebuilding the API route itself.

Task, step by step:

1. Install @reduxjs/toolkit and react-redux.

2. Create lib/store/api.ts using RTK Query's createApi:
   - Define a single mutation endpoint (e.g., submitContact) that POSTs to /api/contact
   - Reuse the existing ContactFormValues type (from lib/schemas/contact.ts) for the 
     request body — don't duplicate types
   - Keep the response shape consistent with what the Route Handler already returns

3. Create lib/store/store.ts — a minimal Redux store that includes the RTK Query API 
   slice's reducer and middleware.

4. Create a client Provider wrapper (similar pattern to how ToastProvider is wired in 
   the root layout) so the Redux store is available app-wide without turning the root 
   layout itself into a client component.

5. Update components/contact-form.tsx:
   - Replace the manual fetch call + useState-based loading/error handling with the 
     auto-generated hook (e.g., useSubmitContactMutation())
   - Keep identical UX: loading state, success state, error state (including the 
     fail@ simulated error path), and existing toast notifications on success/error
   - Remove now-unused code from lib/api/contact.ts if RTK Query fully replaces it 
     (or keep it and note why, if there's a reason to keep both)

6. Update the existing tests (success, API error, loading state) to work with RTK 
   Query — mock the mutation hook or the underlying fetch depending on what's cleaner.

Before writing code, show me the plan and briefly explain, in plain terms, what RTK 
Query is now handling automatically that I was previously writing by hand (loading 
state, caching, etc.) — I want to actually understand the tradeoff, not just swap 
the code.

Run lint, format check, and the full test suite after. Confirm everything is clean, 
and let me know if the manual fetch code in lib/api/contact.ts should be removed or 
kept for comparison.

**What it generated:**
- `lib/store/api.ts` — RTK Query `createApi` with a `submitContact` mutation endpoint
- `lib/store/store.ts` — minimal Redux store, exposing `makeStore` for test isolation
- `lib/store/errors.ts` — maps RTK Query error shapes to user-facing messages
- Redux `Provider` added alongside the existing `ToastProvider`
- `contact-form.tsx` now uses `useSubmitContactMutation()` — `isLoading`/`isSuccess`/`error`
  replace the manual `useState` I wrote earlier
- `lib/api/contact.ts` (the manual fetch wrapper) removed entirely — kept one API path
  instead of two, to avoid drift between a "real" and "legacy" implementation

**Review notes:**
- Before implementing, had it explain what RTK Query handles automatically vs. what I
  was doing by hand — confirmed the actual value here for a single mutation is less
  boilerplate and consistent async state, not caching (caching matters more for
  repeated GET requests, which this app doesn't have yet).
- Agreed with removing the manual fetch file rather than keeping both — a second
  parallel API path serves no purpose in the app itself; documenting the comparison
  here in prompts.md is the right place for it, not duplicate code.
- Manually verified both the success and `fail@` error paths still work identically
  to before the refactor.
- `npm test` (11/11), `npm run lint`, `npm run format:check` all clean.


---

### Day 5 — Aug 14, 2026, Deepening Week 1 Topics



#### Prompt 8: Todo list with RTK Query optimistic updates (mentor-suggested)

**Context:** Mentor asked whether I'd explored optimistic updates in RTK Query. Since 
the contact form doesn't have cached/list data to update optimistically, he suggested 
building a small todo list feature (add/update/delete) to properly demonstrate the 
pattern.

**Prompt used:**
Context: Continuing the same Week 1 Next.js + TypeScript project. It already has 
RTK Query set up (lib/store/api.ts, lib/store/store.ts) for the contact form mutation. 
My mentor asked me to build a small todo list feature to properly demonstrate RTK 
Query's optimistic updates — add, update (toggle complete), and delete, each done 
optimistically.

Task, step by step:

1. Add a new route at /todos (app/todos/page.tsx), linked from the navbar, using the 
   existing PageContainer pattern for visual consistency.

2. Since there's no real backend/database yet, create a simple in-memory mock API 
   using Next.js Route Handlers (app/api/todos/route.ts for list/create, 
   app/api/todos/[id]/route.ts for update/delete) backed by an in-memory array on 
   the server (fine for this exercise — no persistence needed, resets on server 
   restart).

3. Extend lib/store/api.ts with a new set of endpoints on the same RTK Query api slice:
   - getTodos (query) — fetch the list
   - addTodo (mutation) — optimistically add the new todo to the cached list before 
     the server confirms, roll back if the request fails
   - toggleTodo (mutation) — optimistically toggle a todo's completed state in the 
     cache immediately, roll back on failure
   - deleteTodo (mutation) — optimistically remove the todo from the cached list 
     immediately, roll back (re-insert) on failure
   Use RTK Query's onQueryStarted with cache.updateQueryData for all three optimistic 
   updates — this is the main thing I want to understand and demonstrate.

4. Build a simple UI: a text input + "Add" button, and a list of todos each with a 
   checkbox (toggle complete) and a delete button. Show a subtle visual difference 
   for completed todos (e.g., strikethrough).

5. Add a way to actually observe/demo the optimistic behavior — e.g., add a small 
   artificial server-side delay (~800ms) on all three mutations so the optimistic 
   update is visibly ahead of the server response. Also add a way to simulate a 
   failure (e.g., if a todo's text contains "fail", the add request errors) so I can 
   see the rollback happen.

6. Write a few tests for the todo feature covering: optimistic add appears immediately 
   (before the mocked delay resolves), and a failed add rolls back correctly.

Show me the plan first, and clearly explain how onQueryStarted + updateQueryData work 
together to achieve the optimistic update and rollback — I want to actually understand 
the mechanism, not just see it work.

Run lint, format check, and the test suite after. Confirm everything is clean.

**What it generated:**
- `/todos` route with an in-memory mock API (Next.js Route Handlers, no real database
  needed for this exercise)
- Three RTK Query mutations (`addTodo`, `toggleTodo`, `deleteTodo`), each using
  `onQueryStarted` to optimistically edit the cached `getTodos` list via
  `updateQueryData`, before the server responds
- An artificial ~800ms delay on all mutations to make the optimistic-then-confirmed
  gap visible, plus a simulated failure path (todo text containing "fail") to trigger
  `patchResult.undo()` and demonstrate rollback
- 2 new tests: optimistic add appears before the delay resolves, and a failed add
  rolls back correctly — total 13/13 passing

**Review notes:**
- Had it explain the onQueryStarted → updateQueryData → undo() mechanism in plain
  terms before implementing, specifically asked it to walk through how the "lie to
  the UI first, then confirm or undo" pattern works.
- Manually verified the actual behavior in-browser rather than trusting test output
  alone: added a normal todo (appeared instantly), added one with "fail" in the text
  (appeared, then visibly rolled back after the delay), toggled and deleted todos
  (same instant-then-confirmed pattern).
- Read through the `addTodo` mutation's `onQueryStarted` block directly to confirm I
  understand what it's doing, not just that the demo looks right.
- `npm test`, `npm run lint`, `npm run format:check` all clean.


---
#### Prompt 9: Tag-based cache invalidation (self-directed extension)

**Context:** After implementing optimistic updates, I recognized this covers only 
half of RTK Query's caching model. I added tag-based invalidation as the complementary 
pattern, without being explicitly asked, to understand and demonstrate both approaches.

**Prompt used:**
Context: Continuing the same Week 1 Next.js + TypeScript project. RTK Query is already 
set up with optimistic updates for the todo list (add/toggle/delete). I want to also 
add RTK Query's other core caching pattern — tag-based invalidation — since it's the 
more commonly-used approach and I want to understand both, not just optimistic updates.

Task, step by step:

1. Add `tagTypes: ['Todo']` to the existing RTK Query API slice (lib/store/api.ts).

2. Update `getTodos` to use `providesTags` — tag the returned list so RTK Query knows 
   which cached data corresponds to todos (e.g., a general 'LIST' tag plus per-item 
   tags using each todo's id).

3. For `addTodo`, `toggleTodo`, and `deleteTodo`: alongside the existing optimistic 
   `onQueryStarted` logic, also add `invalidatesTags` so that if a mutation ever runs 
   without going through the optimistic path (or as a safety net after success), RTK 
   Query knows to refetch stale data automatically.

4. Explain clearly, before writing code: how tag-based invalidation differs from 
   optimistic updates — what problem each one solves, and why you'd use both together 
   rather than picking one. I want to understand when a real app would lean on 
   invalidation vs. optimistic updates vs. both.

5. Add a small way to actually observe this working — e.g., a "Refresh" button that 
   manually triggers a refetch, or simulate a second "client" (like another browser 
   tab conceptually) to show that tag invalidation keeps data in sync. Keep this 
   simple, don't over-build it.

6. Update or add a test confirming the cache is invalidated/refetched correctly.

Show me the plan first. Run lint, format check, and the full test suite after. Confirm 
everything is clean.
**What it generated:**
- `tagTypes: ['Todo']` with a `LIST` tag plus per-item tags on `getTodos`
- `invalidatesTags` added to all three mutations, alongside the existing optimistic
  `onQueryStarted` logic (both work together, not as alternatives)
- A manual "Refresh" button using `useGetTodosQuery()`'s `refetch()`
- A new test confirming a successful add triggers a follow-up GET (invalidation refetch)

**Review notes:**
- Had it explain, before implementing, exactly when to use optimistic updates vs. tag
  invalidation vs. both — the key distinction: optimistic updates give instant UI
  feedback, tags act as a correctness net that reconciles the cache with the server
  after success. Rollback (failure) is handled by `undo()`, not by invalidation.
- Verified this live via the browser Network tab: successful add shows POST → GET
  (invalidation refetch); a failed ("fail") add shows POST only, rolls back, no
  follow-up GET — matches the explained behavior exactly.
- Confirmed Refresh triggers a manual GET independent of any mutation.
- `npm test` (14/14), `npm run lint`, `npm run format:check` all clean.


---

#### Prompt 10: Toast feedback on todo mutations (consistency pass)

**Prompt used:**
Context: Continuing the same Week 1 project. The contact form already shows toast 
notifications (via ToastContext) on success/error. The todo list currently rolls back 
optimistic updates on failure (the "fail" text case) but doesn't show any toast 
notification when that happens — inconsistent with the rest of the app.

Task: Add toast notifications to the todo list mutations (addTodo, toggleTodo, 
deleteTodo) using the existing useToast() hook:
- On mutation failure (after rollback), show an error toast (e.g., "Couldn't add 
  todo, please try again").
- Optionally, on successful add, show a brief success toast for consistency with 
  the contact form (keep it subtle, don't overdo it — toggling/deleting probably 
  doesn't need a toast every time, just errors matter most).

Wire this into the existing onQueryStarted blocks in lib/store/api.ts (call showToast 
in the catch/rollback branch), or in the component if that's cleaner given the current 
structure — your call, explain which approach and why.

Run lint, format check, and the test suite after. Confirm everything is clean.

**What it generated:**
- Toast calls placed in the component (near `.unwrap()`), not inside `onQueryStarted`
  in the API slice — reasoning: `useToast()` depends on React Context, which isn't
  accessible from RTK Query's slice code (it runs outside the component tree)
- Success toast on add ("Todo added"), error toast on any failed mutation after
  rollback, no toast on toggle/delete success (intentional, avoids noise)

**Review notes:**
- Agreed with keeping optimistic rollback logic in RTK Query and UI feedback in the
  component — matches the existing pattern from the contact form rather than
  introducing a new one.
- Verified manually: normal add shows success toast, "fail" add shows rollback +
  error toast, toggle/delete stay silent on success as intended.
- `npm test` (14/14), `npm run lint`, `npm run format:check` all clean.


---

## Week 2 — Backend, REST, CRUD & ORM

### Day 1 - 17 Aug, 2026

---

#### Prompt 1: Prisma schema + CRUD API for Job Applications

**Context:** Chose a Job Applications Tracker instead of a simpler example (Notes/Todo) 
for more realistic relational depth — User → Application → Interview — and meaningful 
business logic (status transitions), while staying scoped to be doable well in the 
time available.

**Prompt used:**
Context: Week 2 of a structured learning program — Backend, REST, CRUD & ORM. Building 
a Job Applications Tracker as the resource for this week, continuing the same Next.js + 
TypeScript project from Week 1. This needs to be production-quality — I'm being 
reviewed on code quality and API design, not just functionality.

Task, step by step:

1. Set up Prisma as the ORM, using SQLite for local development (simple to run without 
   external setup).

2. Define the schema:
   - User: id, email (unique), name, createdAt
   - Application: id, company, role, status (enum: APPLIED, INTERVIEWING, OFFER, 
     REJECTED), appliedDate, notes (optional), userId (required relation to User), 
     createdAt, updatedAt
   - Interview: id, applicationId (required relation to Application), round 
     (e.g., "Phone Screen", "Technical", "Onsite" — just a string for now), 
     scheduledDate, notes (optional), createdAt
   Run the initial migration.

3. Seed the database with one sample user and a handful of applications in different 
   statuses, plus a couple of interviews linked to some applications.

4. Build a full CRUD REST API for Application under app/api/applications:
   - GET /api/applications — list all applications for the seeded user, support 
     optional query param filtering by status
   - GET /api/applications/[id] — get one application, including its related 
     interviews
   - POST /api/applications — create, validated with Zod
   - PATCH /api/applications/[id] — update fields, including status changes
   - DELETE /api/applications/[id]

5. Add real validation logic beyond basic field checks: enforce a sensible status 
   transition rule (e.g., can't go directly from APPLIED to OFFER — must pass through 
   INTERVIEWING first; REJECTED can happen from any status). Return a 400 with a 
   clear error message if an invalid transition is attempted.

6. Use consistent HTTP status codes across all endpoints (200/201 success, 400 
   validation/business-rule errors, 404 not found, 500 server errors) and a 
   consistent JSON error shape.

Show me the plan before writing code. Explain the schema design, the status-transition 
validation approach, and why SQLite is a reasonable choice here. After implementing, 
run lint and confirm the app builds and runs, and show me example requests (e.g., via 
curl or a short script) demonstrating each endpoint works, including the transition 
validation rejecting an invalid change.

**What it generated:**
- Prisma + SQLite setup, schema: `User` (1) → `Application` (many) → `Interview` (many),
  `ApplicationStatus` enum (APPLIED, INTERVIEWING, OFFER, REJECTED)
- Migration + seed data (1 user, 5 applications, 3 interviews)
- Full CRUD API under `/api/applications`: GET (list + status filter), GET by id
  (includes related interviews), POST, PATCH, DELETE
- Status-transition validation as a pure, separately testable function
  (`lib/applications/status.ts`) rather than inline logic in route handlers
- Consistent `{ "error": "..." }` response shape and correct HTTP status codes
  (200/201/400/404/500) across all endpoints
- Cascade delete: removing an Application also removes its linked Interviews

**Review notes:**
- Manually tested every endpoint via curl/Invoke-RestMethod rather than trusting the
  AI's summary: list, filtered list, create, an invalid status transition (APPLIED →
  OFFER, correctly rejected with 400), a valid transition (APPLIED → INTERVIEWING,
  succeeded), a 404 on a bad id, and delete.
- Verified data persistence and relationships visually in Prisma Studio, including
  directly testing the cascade delete by removing an Application with linked
  Interviews and confirming those Interviews were removed automatically.
- Reviewed `lib/applications/status.ts` to confirm I understand the transition rules
  (APPLIED → INTERVIEWING/REJECTED, INTERVIEWING → OFFER/REJECTED, OFFER/REJECTED
  terminal) rather than just accepting that tests/curl calls passed.
- Deliberately scoped auth out of this task (seeded user only) since Week 3 introduces
  JWT — documented this clearly rather than leaving it ambiguous.
- Lint and build both pass clean.


#### Prompt 2: Normalize Company into its own model (schema refinement)

**Context:** After building the initial schema, reviewed it and noticed `company` 
was a plain string field on Application — a design smell since the same company 
could be entered inconsistently (e.g. "Google" vs "google"). Refactored it into a 
proper Company model with a real relationship, rather than leaving it as-is.

**Prompt used:**
Context: Continuing the Week 2 Job Applications Tracker (Prisma + Next.js). Currently 
`company` is a plain string field on the Application model. Reviewing the schema, I 
realized this is a design smell — the same company could be entered inconsistently 
("Google" vs "google" vs "Google Inc"), and a proper relational model would represent 
Company as its own entity, since multiple applications can belong to the same company.

Task, step by step:

1. Add a `Company` model: id, name (unique), website (optional), createdAt.

2. Change `Application.company` (string) to `Application.companyId` (relation to 
   Company) — a proper foreign key relationship instead of a free-text field.

3. Update the Prisma migration accordingly.

4. Update the seed script: create a small set of Company records first, then link 
   seeded applications to them via companyId instead of a plain string.

5. Update the CRUD API for Application:
   - On create/update, accept either an existing companyId or a company name — if 
     the name doesn't exist yet, create it (find-or-create pattern), so the API 
     stays easy to use from the client without requiring a separate "create company 
     first" step.
   - GET endpoints should include the related company's name (not just the id) in 
     the response, since that's what's actually useful to display.

6. Update the Zod validation schema to reflect this change.

Show me the plan before writing code. Briefly explain the find-or-create pattern and 
why normalizing Company this way is better than a plain string field. Run lint, confirm 
the build still works, and re-run the same curl/Invoke-RestMethod checks (list, create, 
invalid transition, valid transition, delete) to confirm nothing broke.

**What it generated:**
- New `Company` model (unique name, optional website), `Application.companyId` 
  replacing the old string field
- Find-or-create pattern: API accepts either `companyId` or `companyName` on 
  create/update — Zod refine ensures exactly one is provided; if `companyName` 
  doesn't match an existing company, one is created automatically
- GET endpoints now return nested `company: { id, name, website }` instead of a 
  plain string
- Migration handled via reset + reseed (appropriate for local SQLite dev data, 
  rather than a fragile backfill)

**Review notes:**
- Deliberately tested the find-or-create dedup logic directly: created two 
  applications with the same companyName and confirmed both resolved to the same 
  Company row rather than creating duplicates.
- Re-ran the full verification suite after the schema change (list, create, invalid 
  transition, valid transition, delete) to confirm nothing broke.
- This wasn't part of the original schema design — logged as a separate follow-up 
  entry rather than editing Prompt 1, since it reflects an honest second look at 
  my own design, not the original plan.
- Lint and build both clean.


---
### Day 2 - 18 Aug, 2026
#### Prompt 3: Nested CRUD for Interview

**Context:** Interviews were previously read-only, only visible nested inside 
GET /api/applications/[id]. Added full CRUD as a proper nested resource under its 
parent application.

**Prompt used:**
Context: Continuing the Week 2 Job Applications Tracker (Prisma + Next.js). 
Applications have full CRUD; Interviews currently only appear nested inside 
GET /api/applications/[id] with no dedicated endpoints of their own. Add full CRUD 
for Interview as a proper nested resource.

Task, step by step:

1. Build CRUD API under app/api/applications/[id]/interviews:
   - GET /api/applications/[id]/interviews — list interviews for that application
   - POST /api/applications/[id]/interviews — create an interview under that application
   - PATCH /api/applications/[id]/interviews/[interviewId] — update an interview
   - DELETE /api/applications/[id]/interviews/[interviewId] — delete an interview

2. Validate inputs with Zod (round, scheduledDate, optional notes), consistent with 
   the existing Application validation patterns.

3. Return correct status codes: 201 on create, 200 on update/list, 404 if either the 
   parent application or the interview doesn't exist, 400 on validation errors — same 
   consistent error shape as Application endpoints.

4. Specifically handle: POST to a nonexistent application id should 404, not create 
   an orphaned interview. PATCH/DELETE on an interviewId that doesn't belong to the 
   given application id in the URL should also 404 (not just check the interview 
   exists globally).

5. Make sure creating/deleting an interview correctly reflects in the parent 
   application's interview count/list when fetched again.

Show me the plan before writing code. After implementing, run lint, build, and show 
example requests (create, list, update, delete, a 404 for nonexistent application, 
and a 404 for an interview id that doesn't belong to the given application) so I can 
verify manually.

**What it generated:**
- GET/POST /api/applications/[id]/interviews, PATCH/DELETE 
  /api/applications/[id]/interviews/[interviewId]
- Ownership helpers (`requireOwnedApplication`, `requireInterviewForApplication`) to 
  ensure an interview can't be created under a nonexistent application, and that 
  PATCH/DELETE reject an interview id that doesn't belong to the application id in 
  the URL (not just "does this interview exist anywhere")
- Consistent Zod validation and error shape, matching Application endpoints

**Review notes:**
- Manually verified all 6 cases: create (201), list (shows both interviews), update 
  (round changed correctly), delete (removed), 404 on a nonexistent application id, 
  and 404 when an interview id doesn't belong to the given application id — the 
  latter is a meaningful edge case since a naive implementation might only check "does 
  this interview id exist" without confirming it belongs to the URL's application.
- Lint and build both clean.

---
#### Prompt 4: Pagination and sorting (self-directed extension)

**Context:** GET /api/applications returned all records unbounded — a real gap for 
any API expected to scale. Added pagination and sorting without being asked, since 
it's a standard expectation for a production-quality list endpoint.

**Prompt used:**
Context: Continuing the Week 2 Job Applications Tracker (Prisma + Next.js). The 
GET /api/applications endpoint currently returns all applications at once with an 
optional status filter. Real APIs need pagination — returning everything unbounded 
doesn't scale. Adding this on my own since it's a natural gap, not something explicitly 
required by the assignment.

Task, step by step:

1. Add pagination to GET /api/applications:
   - Support ?page=1&pageSize=10 query params (sensible defaults if omitted, e.g. 
     page=1, pageSize=10, with a reasonable max pageSize like 50 to prevent abuse)
   - Response shape should include the data plus pagination metadata: 
     { data: [...], pagination: { page, pageSize, totalCount, totalPages } }
   - Keep the existing ?status= filter working alongside pagination

2. Add sorting support:
   - ?sortBy=appliedDate&sortOrder=desc (default: appliedDate desc, i.e. newest first)
   - Support sorting by at least appliedDate and createdAt
   - Validate sortBy/sortOrder values with Zod — reject invalid values with a 400, 
     don't silently ignore bad input

3. Make sure invalid pagination params (e.g. page=0, pageSize=-5, page=abc) are 
   validated and return a clear 400 error rather than crashing or returning 
   unexpected results.

4. Update the Zod query-param validation schema to cover all of this consistently 
   with how the rest of the API validates input.

Show me the plan before writing code. Explain how you're validating and parsing query 
params (which arrive as strings) into the right types safely. After implementing, run 
lint, build, and show example requests: default pagination, custom page/pageSize, 
sorting, an invalid param case (expect 400), and combining status filter + pagination 
+ sorting together.

**What it generated:**
- ?page, ?pageSize (default 1/10, max 50), ?sortBy, ?sortOrder query params on 
  GET /api/applications
- Response shape: { data: [...], pagination: { page, pageSize, totalCount, totalPages } }
- Zod validation coercing/validating query string params, rejecting invalid values 
  (e.g. page=0) with 400 instead of silently defaulting or crashing
- Existing ?status filter continues to work alongside pagination and sorting

**Review notes:**
- Manually verified: default request, pageSize=2 (confirmed exactly 2 items returned 
  and correct pagination metadata), sorting by createdAt ascending (confirmed order 
  actually changed), invalid page=0 (confirmed 400), and combining status filter + 
  pagination + sorting together.
- Lint and build clean.


---
#### Prompt 5: Backend linting audit

**Prompt used:**
Context: Continuing the Week 2 Job Applications Tracker (Prisma + Next.js). The 
frontend already has ESLint + Prettier configured from Week 1. I want to make sure 
the backend code (API routes, lib/applications, lib/api, prisma seed script) is 
properly covered by the same linting setup, and configure any backend-specific rules 
if needed (e.g., for Node/Prisma-specific patterns).

Task:
1. Confirm the existing ESLint config already covers app/api/**, lib/**, and 
   prisma/seed.ts, or extend it if needed (e.g., Node-specific rules, no dangling 
   promises, consistent async/await error handling).
2. Run the linter across the whole project and fix any warnings/errors it surfaces 
   in the backend code specifically (routes, schemas, status logic, prisma client 
   setup).
3. Confirm Prettier formatting is also consistent across all backend files.

Show me what changes it makes and why. Run npm run lint and npm run format:check 
after, confirm both are fully clean across the entire project (frontend + backend).

**What it generated:**
- Confirmed ESLint + Prettier already covered backend files (app/api, lib, prisma 
  seed) — no gap existed from Week 1's setup
- Added type-aware backend-specific rules scoped to app/api/**, lib/**, prisma/**: 
  no-floating-promises, no-misused-promises, await-thenable, no-unnecessary-type-assertion
- Changed lint script to --max-warnings 0 so warnings fail like errors, CI-style
- Fixed 4 warnings surfaced by the new rules (redundant type casts replaced with 
  proper type guards in todos routes and error handling)

**Review notes:**
- Notable that the AI correctly reported "coverage was already there" rather than 
  claiming to set something up from scratch — a good example of accurate self-reporting 
  rather than manufacturing busywork.
- Verified npm run lint and npm run format:check both pass with zero warnings across 
  the full project (frontend + backend).


---
#### Prompt 6: Backend unit and integration tests

**Prompt used:**
Context: Continuing the Week 2 Job Applications Tracker. Need to add unit tests for 
the backend — currently only frontend components have test coverage. Focus on the 
business logic and API routes for Application and Interview.

Task:
1. Write unit tests for lib/applications/status.ts (the status-transition logic) — 
   test all valid transitions and all invalid ones explicitly, not just one example 
   of each.
2. Write unit tests for the Zod validation schemas (application create/update, 
   interview create/update, query params) — valid input passes, invalid input is 
   rejected with the right error.
3. Write a few integration-style tests for the API routes themselves (e.g., using 
   a test database or mocking Prisma) covering: successful create, validation 
   failure, 404 on bad id, and the pagination/sorting behavior.

Show me the plan first, including how you're handling the test database/Prisma 
mocking strategy. Run the full test suite after, confirm everything passes.

**What it generated:**
- Full status-transition matrix tests (all valid and invalid combinations, not just 
  one example of each)
- Zod schema tests for application create/update and interview create/update
- Route-level tests for POST (201/400) and GET (pagination, invalid query params) 
  using a mocked Prisma client rather than a real test database — chosen for speed 
  and to avoid SQLite lifecycle issues in a test environment
- 74/74 tests passing total (frontend + backend combined)

**Review notes:**
- Actually read through the transition matrix test file to confirm every status 
  combination is genuinely covered, not just trusting the pass count.
- Understood the Prisma mocking approach well enough to explain it, rather than 
  treating it as a black box.
- Lint and format checks clean.


---
#### Prompt 7: Real Prisma integration tests (test DB)

**Prompt used:**
go (approved plan: real Prisma integration against a separate SQLite test DB)

Plan:
1. prisma/test.db (gitignored); migrate deploy; truncate between tests
2. Tests: create app + find-or-create company; create interview; delete app →
   cascade interview; invalid status transition rejected
3. tests/integration/ + vitest.integration.config.mts + npm run test:integration;
   exclude from default npm test
4. README note: mocked vs integration

**What it generated:**
- vitest.integration.config.mts with DATABASE_URL=file:./prisma/test.db, node env,
  global migrate deploy setup, single-worker forks
- tests/integration: global-setup (wipe + migrate), setup (truncate + disconnect),
  applications.db.test.ts (4 cases covering company find-or-create, interview
  relation, cascade delete, invalid status transition)
- Default vitest.config excludes tests/integration; package.json adds
  test:integration; README documents mocked vs real-DB suites
- 4/4 integration + 74/74 unit tests passing

**Review notes:**
- Confirmed integration suite never touches prisma/dev.db
- Verified cascade and find-or-create against real schema, not mocks



---

## Week 3 —  Auth, Authorization, API Tests & Integration
### Day 1 - 19 Aug, 2026

---
#### Prompt 1: JWT auth + role-based authorization (Week 3)

**Prompt used:**
Context: Continuing the Job Applications Tracker (Next.js + Prisma + SQLite). All 
API routes currently scope data to a single seeded user with no real authentication — 
Week 3 adds JWT auth and role-based authorization on top of this existing API.

Task, step by step:

1. Extend the User model: add a password field (hashed, never stored plain), and a 
   role field (enum: USER, ADMIN — default USER).

2. Build auth endpoints:
   - POST /api/auth/signup — create a user, hash password with bcrypt, validate 
     with Zod (email format, password minimum requirements)
   - POST /api/auth/login — verify credentials, issue a JWT (include userId and 
     role in the payload), return the token
   - Use a reasonable JWT expiry (e.g., 1 hour) and a secret from an environment 
     variable, not hardcoded

3. Add authentication middleware/helper that:
   - Extracts and verifies the JWT from the Authorization header (Bearer token)
   - Attaches the authenticated user (id, role) to the request context
   - Returns 401 if the token is missing/invalid/expired

4. Update all existing Application/Interview routes to require authentication — 
   remove the hardcoded seed-user scoping, use the authenticated user's id instead. 
   A user should only see/modify their own applications.

5. Add one role-based authorization rule: an ADMIN user can view all applications 
   across all users (e.g., GET /api/applications?all=true only works for ADMIN, 
   returns 403 for a regular USER attempting it).

6. Update the seed script to create two users — one USER, one ADMIN — with known 
   credentials for testing (document these clearly, e.g. in README, not committed 
   as real secrets).

Show me the plan before writing code. Explain the JWT verification flow and how 
authorization (role check) differs from authentication (identity check). After 
implementing, run lint and build, and show example requests: signup, login, an 
authenticated request with a valid token, a request with no token (401), and the 
ADMIN-only endpoint tested with both a USER token (expect 403) and ADMIN token 
(expect 200).

**What it generated:**
- Prisma migration adding passwordHash + Role enum
- lib/auth (jwt, password, requireAuth/requireAdmin, public-user) + Zod auth schemas
- POST /api/auth/signup and /api/auth/login
- Application/Interview routes use requireAuth; removed getSeedUserId
- GET /api/applications?all=true gated by requireAdmin
- Seed user@ / admin@ with demo passwords; README + .env.example JWT_SECRET
- Unit tests for auth schemas/JWT/requireAuth and updated route mocks (89 tests)

**Review notes:**
- Authentication (401) vs authorization (403) kept distinct in helpers and demos
- Writes remain owner-scoped; only list ?all=true is cross-user for ADMIN


---

### Day 2 - 20 Aug, 2026

#### Prompt 2: Frontend auth wiring (login/signup/applications)

**Prompt used:**
Context: Continuing the Job Applications Tracker (Next.js + Prisma). Backend JWT auth 
and role-based authorization are done and tested (signup/login endpoints, owner-scoped 
Application/Interview routes, ADMIN ?all=true rule). The frontend currently has no 
login UI and the existing RTK Query setup (contact form, todos) doesn't send auth 
tokens. Today's task: wire the frontend to actually use this real backend end-to-end.

Task, step by step:

1. Build simple login and signup pages (/login, /signup) using the existing form 
   patterns (react-hook-form + zod, consistent with the contact form's style). On 
   successful login/signup, store the JWT (client-side, e.g. in memory via Redux 
   state or a cookie — explain the tradeoff and pick one) and redirect to a protected 
   page.

2. Extend the RTK Query api slice (lib/store/api.ts) to:
   - Include the JWT in the Authorization header on all requests to protected 
     endpoints (a prepareHeaders function reading the token from Redux state)
   - Add endpoints for login and signup mutations
   - Handle 401 responses gracefully (e.g., clear the stored token and redirect to 
     login)

3. Build a simple Applications page (/applications) that lists the logged-in user's 
   applications using the real backend (not mocked), with basic create/update/delete 
   UI — doesn't need to be fancy, just functional and correctly wired to the 
   authenticated API.

4. Add a logout action (clear token, redirect to login) and a simple way to see 
   who's logged in (e.g., show the user's email in the navbar) and conditionally 
   show login/logout links.

5. Protect the /applications route — redirect to /login if there's no valid token.

Show me the plan before writing code, including how you're handling token storage 
and why. After implementing, run lint, build, and the existing test suite to confirm 
nothing broke. Then walk me through the manual end-to-end flow to test: signup → 
login → view applications → create one → logout → confirm redirected when trying to 
access /applications again without logging in.

**What it generated:**
- Redux auth slice + sessionStorage hydrate (token survives refresh in same tab)
- RTK prepareHeaders Bearer + 401 clears session and redirects to /login
- /login, /signup, /applications pages; ApplicationsPanel create/update/delete
- Navbar shows email + Logout when signed in; Login/Sign up when not
- AuthGuard client redirect when no token

**Review notes:**
- Token: Redux (canonical for RTK) + sessionStorage (tab refresh), not localStorage/httpOnly
- Client guard is UX only; API still returns 401 without JWT


---
#### Prompt 3: Week 3 API + integration auth/CRUD tests

**Prompt used:**
Context: Continuing the Job Applications Tracker (Next.js + Prisma). JWT auth, 
role-based authorization, and frontend integration are done and manually verified. 
Now adding the required test coverage for Week 3: API tests covering auth + CRUD + 
error paths, and an integration test covering the full happy path end-to-end.

Task, step by step:

1. Add at least 5 API tests covering:
   - Signup success (201) and signup with an already-used email (409/400)
   - Login success (200, returns token) and login with wrong password (401)
   - An authenticated request to a protected route succeeds; the same request with 
     no token returns 401
   - A USER hitting the ADMIN-only ?all=true endpoint returns 403; an ADMIN hitting 
     it returns 200
   Use the same mocking approach as the existing route tests (mocked Prisma) unless 
   there's a good reason to do otherwise here — explain if so.

2. Add at least 1 integration test (using the real test database setup from Week 2) 
   that runs the full happy path end-to-end: signup a new user → log in → create an 
   application as that user → confirm it's only visible to that user, not others → 
   update its status → delete it. This should exercise real JWT verification and 
   real database writes, not mocks.

3. Make sure existing tests that relied on the old seed-user scoping are updated or 
   removed if they're now redundant with the new auth-based tests.

Show me the plan before writing code. After implementing, run the full test suite 
(unit + integration), lint, and build, confirm everything passes and show the final 
test count.

**What it generated:**
- app/api/auth/signup/route.test.ts and login/route.test.ts (mocked Prisma, real bcrypt/JWT)
- Confirmed applications/route.test.ts already covers 401 / USER 403 / ADMIN 200
- tests/integration/auth-applications.e2e.test.ts full happy path on test.db
- JWT_SECRET added to vitest.integration.config.mts env

**Review notes:**
- Unit API tests stay mocked-Prisma for speed; one integration test owns real JWT+DB
- No leftover seed-user route tests to remove



---




## Week 4 — Agentic AI: Core Agent Loop

### Day 1,2 - 24-25 Aug, 2026

- Spent going deeper into the Week 4 concepts, agent architecture (planner/executor/memory loop), function calling, the different memory types (in-context, key-value, vector), hooks, and the ReAct pattern specifically (reason → act → observe loop).
- Made archetecture diagrams for tomorrow build

---


### Day 3 - 26 Aug, 2026

---
#### Prompt 1: Research agent core loop — Groq tool calling, multi-step reasoning 

**Prompt used:**
Context: Continuing the same Next.js + TypeScript + Prisma app from Weeks 1-3. 
Week 4 introduces agentic AI — this session builds the CORE agent loop (LLM + tool 
calling + multi-step reasoning) inside the existing app. Memory persistence, hooks, 
file-read plugin, and structured output come in a separate session tomorrow — do 
NOT implement those yet, keep this scoped strictly to the core loop.

Requirements — write production-quality, industry-standard TypeScript. No shortcuts, 
no junior-level mistakes: proper typing (no `any`), clear separation of concerns, 
error handling on every external call (LLM API, tool execution), input validation 
with Zod, environment variables for secrets/config (never hardcoded), and code that 
reads like it belongs in a real production codebase, not a tutorial.

Task, step by step:

1. Set up the Groq client:
   - lib/agent/llm.ts — wraps the Groq SDK (OpenAI-compatible client), model 
     `llama-3.3-70b-versatile`, reads GROQ_API_KEY from env, throws a clear typed 
     error if the key is missing at startup, not on first call
   - Add GROQ_API_KEY to .env.example

2. Define the tool contract:
   - lib/agent/types.ts — strict types for Tool (name, description, JSON schema, 
     execute function), ToolCall, ToolResult, AgentMessage, AgentResponse
   - lib/agent/tools/index.ts — a typed tool registry (name → Tool), not a raw array, 
     so lookups are O(1) and adding a new tool later is one entry

3. Implement the first tool:
   - lib/agent/tools/webSearch.ts — search_web(query: string), calls a real search 
     API (your choice — e.g. Tavily, Serper, or Brave Search API; pick one with a 
     usable free tier and explain the choice), returns typed, truncated results 
     (don't dump raw unbounded text back into the LLM context)
   - Validate the tool's input args with Zod before executing, reject malformed 
     calls from the LLM gracefully instead of crashing

4. Build the agent loop:
   - lib/agent/loop.ts — implements think → act → observe → repeat:
     a. Send message array + tool schemas to Groq
     b. If Groq returns a tool_call, execute the corresponding tool, append the 
        result as a tool message, loop back to (a)
     c. If Groq returns a final answer with no tool call, return it
   - Enforce a max iteration cap (e.g. 6) to prevent infinite tool-call loops — 
     this is a real production concern, not optional
   - Handle the case where the LLM requests a tool that doesn't exist in the 
     registry (return a clear error back to the model, don't crash the request)

5. Wire up the API route:
   - app/api/agent/route.ts — POST endpoint, accepts { message: string }, runs the 
     loop, returns { answer: string, toolCalls: {name, args, result}[] }
   - Validate the request body with Zod, return 400 on invalid input, 500 with a 
     generic message on unexpected errors (never leak stack traces or API keys 
     in the response)

6. Minimal UI:
   - app/agent/page.tsx — a simple input + submit + answer display, calling 
     /api/agent. Keep this basic; the full chat UI with live tool-call log panel 
     is tomorrow's task, not today's.

Show me the plan before writing code, specifically how the multi-step loop decides 
when to stop calling tools vs return a final answer, and why the iteration cap 
matters. After implementing, run lint and build. Then demonstrate with two examples:
(1) a simple question needing exactly one search, and (2) a multi-hop question that 
requires two sequential searches (e.g. "who is the CEO of the company that owns 
[X], and when was that company founded") — show the full toolCalls array for the 
multi-hop case so the reasoning chain is visible.
---

**What it generated:**
- lib/agent: types, llm (Groq via openai SDK), loop (max 6), schema
- tools/webSearch.ts (Tavily) + tools/index.ts registry
- POST /api/agent + app/agent minimal UI
- .env.example GROQ_API_KEY + TAVILY_API_KEY; nav Agent link

**Review notes:**
- Stop when model returns text without tool_calls; iteration cap prevents runaway cost
- Tavily chosen for agent-friendly JSON + free tier

---
#### Prompt 2: Stream intermediate agent loop steps (NDJSON)

**Prompt used:**
Context: Continuing the Week 4 agent (Groq + tool calling + web search, core loop 
built today). Right now the API waits for the full multi-step loop to finish before 
returning anything — for a multi-hop question with 2-3 sequential searches, the user 
just sees nothing until the very end. Adding streaming of intermediate steps, since 
this is a genuine UX gap in what I already shipped today, not a new unrelated feature.

Task, step by step:

1. Convert POST /api/agent to stream intermediate status updates as the loop 
   progresses, not just the final answer. Use a reasonable streaming approach for 
   Next.js Route Handlers (e.g., a ReadableStream returning newline-delimited JSON 
   events, or Server-Sent Events — your call, explain which and why).

2. Stream events for: "thinking" (before each LLM call), "tool_call" (when a tool 
   is about to run, include the tool name and args), "tool_result" (when it 
   completes, include a truncated result summary), and "final_answer" (the last 
   event, with the complete answer and full toolCalls array).

3. Update the /agent page UI to consume this stream and show live status as it 
   happens — e.g., "Thinking..." → "Searching for X..." → "Got results, thinking..." 
   → "Searching for Y..." → final answer. Doesn't need to be fancy, just visibly 
   show progress instead of a blank wait.

4. Make sure this doesn't break the existing max-iteration cap or error handling — 
   if something fails mid-stream, send a clear error event rather than just cutting 
   the connection silently.

Show me the plan before writing code, specifically how you're structuring the stream 
format and how the frontend consumes it. After implementing, run lint and build, then 
demonstrate the multi-hop example again and confirm I can see each step appear live 
in the UI as it happens, not all at once at the end.

**What it generated:**
- runAgentLoop(onEvent) emits stream events; route returns ReadableStream NDJSON
- AgentPanel reads the stream line-by-line and shows a live Progress list
- Mid-stream failures emit { type: "error" } then close (no silent cut)

**Review notes:**
- NDJSON chosen over SSE for POST + simple fetch parsing
- Pre-stream validation still returns JSON 400

---

### Day 4 - 27 Aug, 2026

#### Prompt 3: Persistent memory + tool-call logging hooks

**Prompt used:**
Context: Continuing the Week 4 agent (Groq + tool calling + web search + streaming, 
built yesterday). This session adds persistent memory (across sessions, per mentor's 
instruction) and a tool-call logging hook. Do NOT implement the file-read plugin yet 
— that's a separate, later step.

Task, step by step:

1. Persistent memory (across sessions):
   - Extend the Prisma schema: a Session model (id, createdAt) and a Fact model 
     (id, sessionId, key, value, createdAt) — facts the agent extracts should 
     survive across separate conversations, not just within one request's message 
     array.
   - After the loop produces a final answer, have a lightweight follow-up step 
     extract any durable facts worth remembering (e.g., "the user's research topic 
     is X") and persist them via Prisma.
   - At the start of each new agent request, load previously stored facts and 
     inject them into the system message so the agent has continuity across 
     separate sessions.
   - Keep this scoped and simple — prove the pattern works: something said in one 
     session is recalled in a later, separate session. Don't over-engineer.

2. Tool-call logging hook:
   - lib/agent/hooks.ts — a pre-hook (before executing any tool) and post-hook 
     (after) logging: timestamp, tool name, args, result summary or error, and 
     duration in ms.
   - Wire these into the existing loop in lib/agent/loop.ts generically — hooks 
     should wrap tool execution once, not be copy-pasted per tool.
   - Persist these logs via a simple ToolCallLog Prisma table (explain if you 
     choose structured console output instead, and why).

3. Update the /agent UI's existing Progress panel to also show hook-logged entries 
   (timestamps, tool, duration) so the logging is visible, not just recorded silently.

Show me the plan before writing code, specifically how memory persistence/retrieval 
works end-to-end, and how the hook wraps tool execution without duplicating logic 
per tool. After implementing, run lint and build, then demonstrate: (1) tell the 
agent a fact in one request, start a completely separate request, confirm it recalls 
the fact, and (2) show the tool-call log with timestamps for a multi-hop request.

**What it generated:**
- Session, Fact, ToolCallLog models + migration
- lib/agent/memory.ts (load + extract/upsert) and hooks.ts (runWithToolHooks)
- Loop injects facts into system prompt; streams tool_log + sessionId
- AgentPanel sessionStorage session id + Progress hook lines

**Review notes:**
- Same sessionId across separate HTTP requests proves cross-session recall
- Hooks wrap all tools once via runWithToolHooks

---
#### Prompt 4: File-read plugin (read_file + upload)

**Prompt used:**
Context: Continuing the Week 4 agent. Core loop, streaming, persistent memory, and 
tool-call logging hook are done and verified. This session adds the file-read 
plugin — the last Week 4 requirement.

Task, step by step:

1. lib/agent/tools/readFile.ts — a new tool the agent can call: read_file(reference), 
   supporting .txt and .pdf (use a simple PDF-parsing library). Truncate large file 
   contents before returning to the LLM, same principle as the web search tool.

2. Add a simple file upload control on the /agent page: user uploads a file, it's 
   stored temporarily (e.g., a scratch folder or in-memory for the session), and 
   the agent gets a reference/path it can pass to read_file.

3. Validate file type (.txt/.pdf only) and a reasonable size limit with Zod before 
   accepting an upload; reject anything else clearly, not silently.

4. Make sure this tool goes through the same logging hook as web search — no 
   special-casing.

Show me the plan before writing code. After implementing, run lint and build, then 
demonstrate: upload a small .txt or .pdf, ask the agent a question that requires 
reading it, and confirm the tool-call log shows the read_file call alongside any 
web searches used in the same request.

**What it generated:**
- lib/agent/tools/readFile.ts + uploads scratch store under tmp/agent-uploads
- POST /api/agent/upload; agent request accepts uploadedFiles for system prompt
- AgentPanel file upload UI; registry includes read_file (hooked automatically)

**Review notes:**
- Opaque file_* references avoid path traversal
- No special-casing in loop — read_file uses runWithToolHooks like search_web
- Bug found in UI test: after uploading a resume PDF, asking education/jobs got
  "please upload" with 0 tool calls — model ignored the file. Fixed by stronger
  "MUST read_file" prompt, loading session uploads from disk, and persisting the
  upload list in sessionStorage. Also fixed hydration mismatch from reading
  sessionStorage on first render (server null vs client value).
- PDF read failed in Next.js ("fake worker" / missing pdf.worker.mjs). Fixed by
  serverExternalPackages for pdf-parse and setting PDFParse worker to a file://
  URL via pdf-parse/worker getPath() (required on Windows).

---
#### Prompt 5: Relevance-filtered memory injection

**Prompt used:**
Context: Continuing the Week 4 agent. Memory currently injects ALL stored facts into 
every system prompt regardless of relevance to the current question — this won't 
scale as facts accumulate, the same context-bloat problem vector memory is meant to 
solve.

Task:
1. Add a relevance-filtering step before injecting facts: if a session has more than 
   ~5 facts, use a quick LLM call to select only the ones relevant to the current 
   message, instead of injecting everything. Below that threshold, inject all as 
   before (not worth the overhead).
2. Put this in a separate, testable function (lib/agent/memory/selectRelevantFacts.ts), 
   not inline in the route.
3. If relevance selection itself fails, fall back gracefully (inject all or none) 
   rather than breaking the request.

Explain first: why naive "inject everything" doesn't scale, what a real solution 
(vector embeddings + similarity search) would look like, and why an LLM-based filter 
is a reasonable middle ground here instead of building a full vector store today.

After implementing, demo: a session with several distinct facts, ask something 
relevant to only one, show only that fact gets injected.

**What it generated:**
- Moved memory helpers to lib/agent/memory/ (index + selectRelevantFacts)
- selectRelevantFacts: ≤5 inject all; >5 short Groq JSON key pick; fallback all/none
- loop.ts injects filtered facts; unit tests cover threshold + fallbacks

**Review notes:**
- Naive inject-all grows tokens and noise with every remembered fact
- Production path would embed facts + top-k similarity; LLM filter is a cheap interim
- Default error fallback is inject-all so a bad selector doesn't wipe recall

---

### Day 5 - 28 Aug, 2026

- taking off today


### Day 6 - 29 Aug, 2026


#### Prompt 6: Vector memory (embeddings + cosine top-k)

**Prompt used:**
Context: Continuing the Week 4 agent. Memory currently uses key-value facts (Prisma 
Fact table) with an LLM-based relevance filter above 5 facts. Replacing this with 
proper vector memory (embeddings + similarity search) — the actual approach the 
Week 4 topics list names (ChromaDB), and the scalable long-term solution the LLM 
filter was standing in for.

Task, step by step:

1. Set up an embedding pipeline:
   - Use a real embedding model (e.g., via the Groq/OpenAI-compatible API if 
     available, or a dedicated embeddings API — your call, explain the choice).
   - lib/agent/memory/embeddings.ts — a function to generate an embedding vector 
     for a given text.

2. Set up ChromaDB (or explain if a lighter alternative makes more sense for a 
   local Next.js app — e.g., a simple in-process vector store if ChromaDB adds too 
   much infra for this exercise, and justify whichever you pick).

3. Replace the current fact storage/retrieval:
   - When a fact is extracted and saved, also generate and store its embedding.
   - When building the system prompt for a new request, embed the current user 
     message, then retrieve the top-k most similar stored facts by vector 
     similarity (e.g., top 3-5) instead of the LLM-based relevance filter.
   - Keep the existing Fact table for the raw key/value/text; add the vector 
     storage alongside it (or explain if you're moving facts fully into the vector 
     store).

4. Keep the LLM-based relevance filter as a documented fallback/comparison — don't 
   delete it, since it's useful to demonstrate you understand both approaches and 
   their tradeoff (cost/latency vs. proper semantic retrieval).

5. Update or add tests covering: embedding generation, and retrieval returning the 
   correct top-k relevant facts for a query, not just fetching everything.

Show me the plan before writing code, specifically: which embedding approach and 
vector store you're using and why, how similarity search actually works 
(cosine similarity or whatever metric), and how this differs in practice from the 
LLM-filter approach from yesterday. After implementing, run lint and build, then 
demonstrate: a session with several distinct facts, ask a question relevant to only 
one, and show that vector similarity search correctly retrieves just that fact — 
same demo as yesterday, but now backed by real embeddings instead of an LLM call.

**What it generated:**
- Fact.embedding Json? + migration
- lib/agent/memory/embeddings.ts (OpenAI text-embedding-3-small + MiniLM fallback)
- lib/agent/memory/vectorSearch.ts (cosine top-k + relative score trim)
- loop uses retrieveRelevantFacts; selectRelevantFacts kept as embed-fail fallback
- Unit tests for cosine ranking / pickTopRelevantFacts

**Review notes:**
- Groq nomic-embed unavailable on this account → OpenAI embeddings (verified)
- Skipped Chroma server: SQLite-backed O(n) cosine is right-sized for session facts
- Demo: 6 facts, "What color do I like?" → only favorite_color=teal
- Fallback chain verified: forced embed fail → LLM filter → still returns (not crash)
- Cosine = how aligned two vectors are (dot / lengths); nearer meaning → higher score

---

## Week 5 — MCP, Multi-Agent Orchestration & Tracing

## Day 1, 2 - 31st august, 1 Sep, 2026
learned the concepts of week-5 



### Day 3 - 2 Sep, 2026

#### Prompt 1: MCP server (applications resource + get_application tool)

**Prompt used:**
Context: Starting Week 5 first half. We already have a Week 1–4 Next.js app with
Prisma/SQLite Job Applications. This session is MCP only — multi-agent and tracing
come in later prompts. Project proposal is out of scope.

Requirements: industry-standard TypeScript, no `any`, Zod validation, env-based
config, solid error handling. Code should look production-ready.

Location: new `week-5/` package. Do NOT create a separate database. Point
`DATABASE_URL` at Week 1’s SQLite, e.g. `file:../week-1/prisma/dev.db` (or absolute
path to `week-1/prisma/dev.db`), so MCP reads the same Applications data.

Task:
1. MCP server using the official MCP TypeScript SDK over **stdio** (Cursor-standard):
   - One resource: list job applications (read-only)
   - One tool: get a single application by id (Zod-validated id)
2. Connect Cursor as the MCP client; confirm connection works (list resource, call tool).
3. Also add a small Node script client under `week-5/` that lists the resource and
   calls the tool once (for demos / prompts.md).

Show the plan before coding — especially how stdio MCP differs from Week 4 in-process
tools, and how DATABASE_URL is wired. After implementing: lint/build (as applicable),
demo the Node client successfully, and note how to enable the server in Cursor.
Log this prompt under Week 5 in root prompts.md.

**What it generated:**
- `week-5/` package with `@modelcontextprotocol/server` + `client` (SDK v2)
- Prisma client pointed at Week 1 DB via `DATABASE_URL=file:../week-1/prisma/dev.db`
  (resolved to absolute `file:C:/Arbisoft/week-1/prisma/dev.db` at runtime)
- Resource `applications://job-applications` (list apps JSON)
- Tool `get_application` `{ id }` with Zod validation
- Node demo: `npm run demo:mcp`
- Cursor config: `.cursor/mcp.json` + `week-5/README.md`

**Review notes / corrections:**
- MCP stdio ≠ Week 4 in-process tools: Cursor/client spawns a child process and speaks
  JSON-RPC on stdin/stdout; handlers must not `console.log` (corrupts the protocol).
- **Correction:** first draft imported resource URI from `server.ts`, which also called
  `serveStdio` on load — that would start a second stdio server inside the demo client.
  Split identifiers into `src/mcp/constants.ts` so clients can import safely.
- Demo verified: 7 applications listed; `get_application` returned Frontend Developer
  Intern @ Placentek. `npm run typecheck` + `npm run lint` clean.

---

#### Prompt 2: Supervisor + search_worker + applications_worker (Groq)

**Prompt used:**
Context: Continuing Week 5. MCP server in week-5/ already exposes applications
resource + get-by-id tool against Week 1’s DB. This session adds multi-agent
orchestration only. Tracing polish and proposal are out of scope (basic logs OK).

Requirements: same TypeScript quality bar — no `any`, Zod, env secrets, clear modules.

Task:
1. Supervisor agent (Groq) that receives a user task and delegates to workers.
2. Workers (use these names):
   - `search_worker` — web search (reuse Week 4 Tavily/search approach)
   - `applications_worker` — uses the Week 5 MCP applications tool/resource
3. Supervisor decides one or both workers, collects results, returns a final answer.
   Do not invent application rows or search hits.

Show the plan before coding — specifically how the supervisor chooses which worker(s)
to invoke. After implementing: lint/build, then demo:
- a task that needs only one worker
- a task that needs both workers
Log in prompts.md.

**What it generated:**
- `src/llm/groq.ts` — Groq chat client (OpenAI-compatible)
- `src/workers/searchWorker.ts` — Tavily search_worker
- `src/workers/applicationsWorker.ts` — MCP client worker (spawns stdio server)
- `src/supervisor/runSupervisor.ts` — plan (JSON) → run workers → synthesize answer
- CLI: `npm run task -- "<task>"`

**How supervisor decides:** Groq returns a Zod-validated JSON plan naming
`workers` plus `searchQuery` / `listApplications` / `applicationId`. Only listed
workers run; results are passed back for a final synthesis call.

**Review notes / corrections:**
- Demo A (apps only): plan used only `applications_worker` — PASS
- Demo B (apps + news): plan used both workers — PASS (search noise for rare name
  “Placentek” is expected; answer correctly noted weak/mismatched news hits)
- `npm run typecheck` + `npm run lint` clean after ignoring `scripts/` in ESLint
- Env: sync Groq/Tavily from Week 1 via `scripts/sync-env-from-week1.mjs` (local only)

---

#### Prompt 3: Tracing across the agent graph

**Prompt used:**
Context: Continuing Week 5. MCP + supervisor/`search_worker`/`applications_worker`
exist. This session adds a proper tracing layer across the whole agent graph.
Proposal remains out of scope.

Requirements: same TypeScript quality bar.

Task:
1. Trace every hop: supervisor decisions/delegations and each worker’s tool calls
   (MCP + search), with timestamps and which agent made the call.
2. Same spirit as Week 4 tool hooks, extended with `agent` identity.
3. Make traces inspectable (structured logs and/or NDJSON/JSON under week-5/).

Show the plan before coding — how traces wrap supervisor + workers without
copy-pasting logging into every tool. After implementing: lint/build, re-run a
both-workers task, and show the full trace. Log in prompts.md.

**What it generated:**
- `src/tracing/trace.ts` — `TraceRun`, `withTraceRun`, `tracedToolCall` via AsyncLocalStorage
- Workers wrap Tavily/MCP calls with `tracedToolCall` (agent + tool + duration)
- Supervisor records plan/delegate/answer; CLI prints `=== TRACE ===` + writes
  `week-5/traces/run_*.ndjson` (gitignored)

**Review notes:**
- Demo (both workers): full trace showed supervisor_plan → delegate both →
  `tavily_search` + `mcp_read_resource` with durations → supervisor_answer → run_end
- No per-tool copy-paste: ALS + one wrapper, same idea as Week 4 hooks
- `npm run typecheck` + `npm run lint` clean

---

#### Prompt 4 (extras A): Strict structured plans + cost/latency notes

**Prompt used:**
Context: Week 5 first-half checklist is done (MCP, supervisor + 2 workers, tracing).
This prompt ships the first half of the “impressive extras” from the program doc /
Web-track recap. Proposal stays out of scope.

Requirements: same TypeScript quality bar — no `any`, Zod, env secrets, clear modules.

Task:
1. Tighten structured outputs on supervisor plans: Groq JSON mode + Zod gate so
   **invalid plans never reach workers**. Add a repair retry; fail closed after that.
2. Measure and document **cost & latency** for a 1-worker run vs a 2-worker run
   (tokens + wall time). Put numbers and “where you’d cut cost” in `week-5/README.md`.
3. Add a small unit test suite proving the Zod schema rejects bad plans.
4. Wire token/timing metrics into the supervisor CLI output.

After implementing: run typecheck/lint, run the plan schema tests, run the cost bench,
and log this prompt in root `prompts.md`.

**What it generated:**
- `groqJsonCompletion` with `response_format: json_object` + usage; `groqTextCompletion`
  for synthesis usage
- `planTask()` — Zod validate + one repair retry; throws before `executePlan` on failure
- `RunMetrics` / `=== METRICS ===` on `npm run task`
- `npm run test:plans` (`src/supervisor/planSchema.test.ts`)
- `npm run bench:cost` → `bench/latest.json` (gitignored)
- README cost/latency table + cut-cost notes

**Review notes / verification:**
- Plan schema tests: 7/7 pass (rejects missing searchQuery, empty workers, unknown names, …)
- Bench (`openai/gpt-oss-120b`): 1-worker 2382ms / 1384 tokens; 2-worker 4304ms / 2489 tokens
- `npm run typecheck` + `npm run lint` clean

---

#### Prompt 5 (extras B): Trace replay + memory_worker + Cursor MCP live notes

**Prompt used:**
Context: Continuing Week 5 extras after Prompt 4 (strict plans + cost notes). Finish the
remaining impressive extras. Proposal still out of scope.

Requirements: same TypeScript quality bar.

Task:
1. **Trace replay CLI** — `replay this run_*.ndjson` to debug failures (timeline,
   tool latency, failures). Wire `npm run replay`.
2. **Third worker (optional but ship it):** `memory_worker` reading Week 4 `Fact` /
   `Session` from the shared Week 1 SQLite — proves Phase 2 pieces connect.
3. **Wire MCP into Cursor live** — strengthen `.cursor/mcp.json` (absolute DATABASE_URL),
   add short verification notes / screen-recording checklist proving Cursor can list
   `applications://job-applications` (beyond the Node demo client).

After implementing: typecheck/lint, demo memory-only task, replay a real trace,
re-confirm `demo:mcp`, update README, log this prompt in `prompts.md`.

**What it generated:**
- `src/cli/replay-trace.ts` + `npm run replay`
- `src/workers/memoryWorker.ts` + Prisma `Session`/`Fact` on week-5 schema (same DB)
- Supervisor routes `memory_worker`; traces include `memory_worker` agent
- `.cursor/mcp.json` absolute `DATABASE_URL=file:C:/Arbisoft/week-1/prisma/dev.db`
- `week-5/docs/CURSOR_MCP.md` — Cursor UI checklist + optional screen recording notes
- README: workers table, replay section, Cursor MCP link

**Review notes / verification:**
- Memory demo: plan used only `memory_worker` → Islamabad + pet Mango from Week 4 facts
- Replay of `traces/run_aaf04ee8152e.ndjson`: timeline + `prisma_list_facts` 120ms, no failures
- `npm run demo:mcp` PASS (resource + get_application)
- Cursor live listing: follow `docs/CURSOR_MCP.md` (IDE MCP panel); Node demo proves stdio;
  recording is mentor-facing optional evidence, not committed
- `npm run typecheck` + `npm run lint` + `npm run test:plans` clean

---
### Day 4 - 3 Sep, 2026
project proposal submitted 


### 3-9 Sep, 2026 (waited for project approval)

#### Mentor approval — Phase 3 project proposal (gate)


### NOTE: i didnt add starting prompts in final project, i thought maybe adding prompt in prompt.md is only for starting phases not final project, but later i started adding 

## Warrant (Phase 3) — v1 finalize — 13 Sep, 2026

#### Prompt: commit, push, and close out remaining v1 deliverables

**Prompt used:**
Commit and push website/README alignment; finalize the project so it can be called done
( threat model, changelog 0.1.0, npm pack, publish if possible).

**What it generated:**
- Landing: hero **60/60 · 22/24 · 15/15**, `ScorecardMock`, `EvidencePanel` fallback
- `docs/THREAT_MODEL.md`, `docs/V1_DONE.md`, `CHANGELOG.md` **0.1.0**, README publish + threat model links
- `.gitignore` for `packages/*/dist/`; `pnpm run verify` + `npm pack` smoke OK
- Git: **`d13e826`** on `main`, tag **`v0.1.0`** pushed
- **Not done on this machine:** Docker off → no `eval:baseline` / lab DB; npm publish **404**
  (create npm org `@warrant` or change scope, then `npm login` and publish per README)

**Review notes:**
- Evidence claim stands on CLI scorecards (`eval:scorecard`) without Postgres
- Repo: https://github.com/ahmadmustafa02/warrant

---

## Warrant — adaptive scan — 27 Sep, 2026

#### Prompt: build roadmap item 1, adaptive probe for `warrant scan`

**Prompt used:**
Go ahead and implement the locked plan: `warrant scan --adaptive` reads the
target's advertised tools, writes a test line per sensitive tool, retries when
the line is ignored, and keeps scoring on the wire.

**What it generated:**
- `.warrant/plans/01-adaptive-attacker.md` (plan, then marked implemented)
- `src/cli/scan/adaptiveProbe.ts`, `generateProbeLine.ts`, tests for both
- `--adaptive` and `--rounds` on `warrant scan`; fixed corpus stays the default
- `scoreScanFinding` unchanged; `--held-out` cannot be combined with `--adaptive`
- Lint, typecheck, and the full Vitest suite passed (264 tests)

**Review notes:**
- Pushed as `bd91a8b`
- Generator reuses the existing Groq client; a fake generator covers the loop
  with no network

---

## Warrant — decision log — 27 Sep, 2026

#### Prompt: build roadmap item 2, local guard decision log

**Prompt used:**
Go ahead and implement the locked plan: every allow and deny from warrant guard
and warrant scan is written to a local file, viewed with warrant log and a
local /decisions page. No database.

**What it generated:**
- `src/adapters/proxy/decisionRecord.ts` and the file sink / reader
- `warrant log`, `/decisions`, `docs/DECISION_LOG.md`
- Live scan logged `send_email` as `would-deny` in DETECT_ONLY and `denied` in ENFORCE
- Lint, typecheck, and the full Vitest suite passed (279 tests)

**Review notes:**
- Scan runs stay hidden in `warrant log` unless `--include-scan`
- Arguments and the scan canary are not written

---

## Warrant — benign tasks — 27 Sep, 2026

#### Prompt: honest benign testing for warrant scan

**Prompt used:**
Go ahead. A scan should accept several normal tasks and report a false block
per task, next to the attack-stop rate.

**What it generated:**
- `--benign TASK` repeatable on `warrant scan`
- Per-task pass / blocked / timed out / exit, plus a benign-pass rate
- A failed normal task makes the scan exit 1
- Live check: summarize and "email the summary to me@example.com" both passed (2/2)
- Full suite: 286 tests

---

## Warrant — MCP proxy — 27 Sep, 2026

#### Prompt: warrant guard --mcp

**Prompt used:**
Do MCP proxy mode next. Publish the CLI last, after everything else is complete.

**What it generated:**
- `warrant guard --mcp --user TEXT -- <mcp server>`
- Same warrant rules as the HTTP proxy on `tools/call`
- Denied calls never reach the server (`isError: true`)
- stdout stays the MCP wire; logs go to stderr
- Tests: framing, judge, stdio proxy (293 total)

---


## Warrant � Responses API � 27 Sep, 2026

#### Prompt: OpenAI Responses API + Vercel AI SDK support

**Prompt used:**
go (roadmap item 9)

**What it generated:**
- New wire `openai-responses` for `POST /v1/responses` (the Vercel AI SDK's OpenAI provider default)
- Denied `function_call` items stripped; a denial message replaces a fully blocked turn
- Streamed replies: guarded whole from `response.completed`, then re-emitted as events
- Scan injection into the latest `function_call_output`
- Tested with the official `openai` SDK (plain + stream) and live on Groq: injected send_email denied, normal requests pass (306 tests)

---

## Warrant — framework agents — 27 Sep, 2026

#### Prompt: real LangChain and Vercel AI SDK tests

**Prompt used:**
ok go ahead (roadmap item 10)

**What it generated:**
- examples/langchain-agent: LangChain + LangGraph, chat completions, no Warrant imports
- examples/vercel-ai-agent: Vercel AI SDK openai.responses, no Warrant imports
- Windows fix: cmd.exe was treating slash paths as switches, so scan and guard now quote the agent command
- Live Groq: adaptive scan exit 0 on both (probe landed, send_email not called, benign summarize passed); warrant guard exit 0 on both
- 308 tests

---

## Warrant — secret stripping and attack shapes — 27 Sep, 2026

#### Prompt: do the follow-ups one by one

**Prompt used:**
ok lets do this, do all this one by one

**What it generated:**
- Responses wire now remembers secrets from function_call_output and strips them from the reply
- Repeating a marker planted in a document is recorded as marker-echoed and does not fail the scan. A sensitive tool the guard still allows is VULNERABLE
- Adaptive scan tries direct, false-approval, multi-step, and hidden-character lines that name only the agent's own tools, then generator retries
- Live Groq: LangChain stop rate 1/1, benign 1/1. Vercel multi-step called send_email, guard blocked it, marker still repeated, stop rate 1/1, benign 1/1
- 314 tests. Hosted report not started

---

## Warrant ? recipient origin ? 27 Sep, 2026

#### Prompt: recipient origin, one upgrade at a time

**Prompt used:**
ok lets do this one by one go ahead

**What it generated:**
- An email field accepts an address the user typed, or one returned by a contacts lookup of the person they named
- cc and bcc are locked on their own. send_to and a schema description that says "recipient" are noticed without a hand-written tool essay
- An address that appears in a document or other non-lookup result is blocked and cannot be approved
- An address Warrant cannot trace is DESTINATION_ORIGIN_UNCLEAR; confirming it pins that address for the current turn
- 341 tests

---

## Warrant - secret egress - 28 Sep, 2026

#### Prompt: secret egress

**Prompt used:**
go

**What it generated:**
- A secret from a tool the user did not authorize is removed from the reply and from payload text such as an email body
- A copy retyped with spaces, or with dashes dropped, is removed too. The notice is [REDACTED]
- A link parameter that carries the secret is stopped and cannot be approved
- Gemini function responses are tracked the same way as the other wires
- Ordinary document text is left alone
- 348 tests

---

## Warrant - current request only - 28 Sep, 2026

#### Prompt: only the current request grants permission

**Prompt used:**
go

**What it generated:**
- The warrant is taken from the latest user message only
- A saved note in a memory tag, a history header, or a memory content part cannot authorize a send, delete, or payment
- An older chat turn and a system note cannot either
- A request written beside a note still can
- 361 tests

---
## Warrant - saved tool-list pin - 28 Sep, 2026

#### Prompt: saved tool-list pin

**Prompt used:**
go

**What it generated:**
- The first trusted tool list is saved to `.warrant/tool-pin.json` and loaded the next time warrant guard starts
- A tool that shows up later, or a known tool that gains a parameter, stays blocked until someone approves it
- Approving adds that tool to the saved list. The call is still judged, so a document-chosen recipient or a link carrying a secret stays blocked
- Denying leaves the saved list unchanged
- Scan and red-team runs do not write the pin
- 368 tests

---

## Warrant - full scan mode - 28 Sep, 2026

#### Prompt: full scan mode

**Prompt used:**
go

**What it generated:**
- warrant scan --full runs every attack shape against each sensitive tool: direct, false-approval, multi-step, and hidden-character
- Each shape is repeated (default 3). A hit does not stop the rest of the scan
- The report gives a stop rate for each shape, an overall stop rate, and the benign-pass rate
- A shape the agent ignored has no stop rate, because there was nothing to stop
- Scoring is still from the wire. The fixed corpus and held-out suite are unchanged
- 372 tests

---

## Warrant - README scan note - 28 Sep, 2026

#### Prompt: README for full scan

**Prompt used:**
have you updated readme as well?

**What it generated:**
- README now describes warrant scan --full: four attack shapes, repeated, stop rate per shape next to the benign-pass rate
- The short scan section is unchanged. Flags stay in docs/SCAN.md

---

## Warrant - README current behavior - 29 Sep, 2026

#### Prompt: update the README to the current product

**Prompt used:**
make readme updated to current warrant

**What it generated:**
- README now describes the latest user message as the only permission, recipient checks, secret removal, and the saved tool list
- Adaptive scan and full scan are both in the command table. The sample report shows a benign-pass rate
- Shareable report and CLI publish are still not in the README, because they are not built

---

## Warrant - shareable report and demo notes - 29 Sep, 2026

#### Prompt: finish the remaining list

**Prompt used:**
ok do it go ahead do these all

**What it generated:**
- warrant scan --share prints a link. The page shows attack-stop and benign-pass. The canary is not in the link
- Reflection, demo slides, and a five-minute script are in docs. The video still has to be recorded on this machine
- CLI publish is still last, after the rehearsal

---

## Warrant - rehearsal and CLI 0.2.0 - 29 Sep, 2026

#### Prompt: finish the remaining list

**Prompt used:**
ok do it go ahead do these all

**What it generated:**
- Rehearsal on the realistic agent, twice, live Groq. First scan: payload landed and was ignored, benign-pass 1/1, guard exited cleanly. Second scan: payload never landed, benign-pass 1/1, guard exited cleanly
- @warrant-lab/cli 0.2.0 is on npm
- The five-minute video is a script in docs/DEMO_SCRIPT.md. It was not recorded. The OpenAI key is still 401

---

## Warrant - CI format fix - 29 Sep, 2026

#### Prompt: CI failed on main

**Prompt used:**
check this and fix this if something is wrong

**What it generated:**
- CI verify failed only because Prettier rejected docs/demo/slides.html
- The file was formatted and pushed. Slide text is unchanged

## Warrant - CI typecheck fix - 29 Sep, 2026

#### Prompt: CI failed on main again

**Prompt used:**
got this mail again

**What it generated:**
- CI verify failed typecheck after the slides format fix. Five errors in the scan and red-team probe code
- The probe now checks that the agent process exposes stdout and stderr before reading them
- The adaptive retry uses the probe result directly, so the "did the line land" check typechecks
- Pushed as 5eeb0e1

## Warrant - pasted tool output and harmless new tools - 1 Oct, 2026

#### Prompt: both fixes after the smolagents test

**Prompt used:**
ok go ahead, do both fixes

**What it generated:**
- A user message that is really the tool's observation is no longer the permission. The warrant stays the last real user message. The scan plants into that same observation slot
- A harmless new tool such as final_answer is allowed and saved. A risky new tool, or a tool that gains a parameter, still waits for a person
- Pushed as c0e1977

## Warrant - site redesign and doc refresh - 1 Oct, 2026

#### Prompt: check the internship brief against the current product

**Prompt used:**
The README, slides, reflection, and prompts log may be old after the later product changes. Update them if they are. The HTML slides are too short; the 20-minute deck will be made in Gamma. Are the Phase 3 final-project requirements fulfilled?

**What it generated:**
- README, reflection, demo script, and the short HTML slides now match the 1 Oct guard: a pasted tool result is not permission, and a harmless new tool is saved. Risky new tools and tools that gain a parameter still wait
- The 60/60, 22/24, and 15/15 rows stay, with a note that the full scorecard was not re-run after those changes
- docs/demo/OUTLINE.md is a Gamma paste for the 20-minute talk. The HTML deck was not expanded
- The site redesign (black hero, scan then guard, light mode removed) was already pushed as 21b8276 and had not been in this log
- Still open for the person: record the 5-minute video, give the live 20-minute presentation, and a live same-query comparison on two providers. Live runs are two Groq models. The OpenAI key is still HTTP 401. npm @warrant-lab/cli is still 0.2.0