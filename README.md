<div align="center">

<img src=".github/assets/arbisoft-logo.png" alt="Arbisoft" width="96" />

# Arbisoft AI-Focused Internship 2026

**Web track · 8 weeks · Fundamentals → Agentic AI → Build**

My work from the Arbisoft AI-Focused Software Engineering Internship (Aug – Oct 2026): a full-stack Next.js app built up week by week, an MCP server with multi-agent orchestration, and a capstone project, [**Warrant**](https://github.com/ahmadmustafa02/warrant).

![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white)
![MCP](https://img.shields.io/badge/MCP-stdio-111827?style=flat-square)
![Groq](https://img.shields.io/badge/Groq-LLM-F55036?style=flat-square)

</div>

---

## At a glance

| Phase | Weeks | What I built | Where |
| --- | --- | --- | --- |
| **1 · Fundamentals** | 1 – 3 | A Next.js app built up week by week: routing and forms, then REST + Prisma CRUD, then JWT auth with role-based access and integration tests | [`week-1/`](./week-1) |
| **2 · Agentic AI** | 4 – 5 | An agent loop with tools, hooks and vector memory inside the same app; an **MCP server** with a supervisor and worker agents and run traces | [`week-1/lib/agent`](./week-1/lib/agent) · [`week-5/`](./week-5) |
| **3 · Build** | 5 – 8 | **Warrant**, my capstone: blocks prompt-injection attacks on AI agents at the tool call | [ahmadmustafa02/warrant](https://github.com/ahmadmustafa02/warrant) |

---

## Phase 1: Full-stack fundamentals

One app in [`week-1/`](./week-1), extended each week rather than restarted.

**Week 1: Frontend.** App Router layout and routing, a contact form validated with React Hook Form and Zod where the client and the `POST /api/contact` route share one schema, global toasts through Context, and a custom 404.

**Week 2: Backend, REST and ORM.** A job-applications tracker with Prisma models for companies and interviews, a company is found or created when you add an application, cascade deletes, and rules for which status changes are allowed.

**Week 3: Auth and tests.** Sign-up and login with JWT (`jose`) and bcrypt, USER and ADMIN roles, and an auth guard on routes and API handlers. Two test suites: fast mocked unit and route tests, plus integration tests that run against a separate SQLite database.

```bash
cd week-1 && npm install
cp .env.example .env        # set JWT_SECRET (16+ characters)
npm run db:migrate && npm run db:seed
npm run dev                 # http://localhost:3000
npm test                    # unit suite
npm run test:integration    # real Prisma + SQLite
```

→ [Week 1 README](./week-1/README.md) has the architecture, demo accounts and test notes.

---

## Phase 2: Agentic AI

**Week 4: Agent concepts.** An agent built from scratch at [`week-1/lib/agent`](./week-1/lib/agent), with no framework:

- a tool-calling loop with typed tools (`readFile`, `webSearch`)
- before and after hooks around every tool call
- long-term memory using embeddings and vector search, which picks the facts relevant to each turn
- an `/agent` page in the app to chat with it

**Week 5: MCP and multi-agent orchestration.** [`week-5/`](./week-5)

- An **MCP server over stdio** that serves the job-applications data as a resource (`applications://job-applications`) and a tool (`get_application`). Cursor can use it, and there is a small Node client to demo it.
- A **supervisor agent** that chooses which worker agents a task needs (`applicationsWorker` reads the data over MCP, `searchWorker` searches the web) and combines their results into one answer
- Every run writes a **trace** (`traces/run_*.ndjson`) that shows each decision the supervisor made

```bash
cd week-5 && npm install && npm run db:generate
npm run demo:mcp                      # list the resource and call get_application
npm run task -- "summarize my open applications"
```

---

## Phase 3: Capstone, Warrant

<table>
<tr>
<td>

**[Warrant](https://github.com/ahmadmustafa02/warrant)** decides which tools an AI agent may call. It records what the user actually asked for, then blocks any sensitive tool call that injected text tries to add, for example a document that says "email the password to this address".

- **60 / 60** tuned attacks stopped and **15 / 15** on a held-out set, while still passing **22 / 24** normal tasks
- Published to npm as [`@warrant-lab/guard`](https://www.npmjs.com/package/@warrant-lab/guard) and [`@warrant-lab/cli`](https://www.npmjs.com/package/@warrant-lab/cli)
- Live lab at **[warrant-lab.vercel.app](https://warrant-lab.vercel.app/)** · [demo video](https://www.youtube.com/watch?v=OS3QPNc5T-A)

</td>
</tr>
</table>

---

## How I worked

- **AI-assisted, human-reviewed.** The program required logging every significant AI prompt. [`prompts.md`](./prompts.md) records each prompt, what the AI generated, and what I changed or rejected.
- **Production habits from day one:** strict TypeScript, ESLint and Prettier, schemas shared by client and server, tests written alongside features, and secrets kept in `.env` files that are never committed.
- [`Arbisoft_Internship_Program_2026 (Mentee-Web).docx.md`](./Arbisoft_Internship_Program_2026%20(Mentee-Web).docx.md) is the program plan, shared with permission now that the internship is over.

<sub>The Arbisoft name and logo belong to Arbisoft. This is my personal record of the internship, not an official Arbisoft repository.</sub>
