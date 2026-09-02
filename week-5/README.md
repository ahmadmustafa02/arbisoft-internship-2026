# Week 5 — MCP Applications Server

Exposes Week 1 Job Applications over **MCP stdio** for Cursor (and a small Node demo client).

## Database

Uses the **Week 1** SQLite file — no separate Week 5 DB:

```env
DATABASE_URL="file:../week-1/prisma/dev.db"
```

## Scripts

```bash
npm run db:generate
npm run demo:mcp          # list resource + call get_application
npm run task -- "..."     # supervisor + workers (+ TRACE section)
npm run typecheck
npm run lint
```

Traces are written to `traces/run_*.ndjson` (gitignored).

## Cursor MCP config

Add to Cursor MCP settings (project or user). Adjust the absolute path:

```json
{
  "mcpServers": {
    "arbisoft-applications": {
      "command": "npx",
      "args": ["tsx", "src/mcp/server.ts"],
      "cwd": "C:/Arbisoft/week-5",
      "env": {
        "DATABASE_URL": "file:../week-1/prisma/dev.db"
      }
    }
  }
}
```

Then in Cursor: list resources → `applications://job-applications`, call tool `get_application` with an application id.
