import { AsyncLocalStorage } from 'node:async_hooks';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';

export type TraceAgent =
  | 'supervisor'
  | 'search_worker'
  | 'applications_worker';

export type TraceEventType =
  | 'run_start'
  | 'supervisor_plan'
  | 'supervisor_delegate'
  | 'tool_call_start'
  | 'tool_call_end'
  | 'supervisor_answer'
  | 'run_end'
  | 'error';

export interface TraceEvent {
  ts: string;
  runId: string;
  agent: TraceAgent | 'system';
  type: TraceEventType;
  tool?: string;
  durationMs?: number;
  ok?: boolean;
  summary?: string;
  detail?: unknown;
}

const week5Root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
);

const TRACE_DIR = path.join(week5Root, 'traces');

const storage = new AsyncLocalStorage<TraceRun>();

function newRunId(): string {
  return `run_${randomBytes(6).toString('hex')}`;
}

function summarize(value: unknown, max = 220): string {
  try {
    const raw = typeof value === 'string' ? value : JSON.stringify(value);
    if (raw.length <= max) {
      return raw;
    }
    return `${raw.slice(0, max - 1)}…`;
  } catch {
    return '[unserializable]';
  }
}

/**
 * One agent-graph run. Prefer accessing via getActiveTrace() inside workers
 * so tool wrappers don't need the tracer threaded through every call site.
 */
export class TraceRun {
  readonly runId: string;
  readonly startedAt: string;
  readonly events: TraceEvent[] = [];
  private filePath: string | null = null;

  constructor(runId = newRunId()) {
    this.runId = runId;
    this.startedAt = new Date().toISOString();
  }

  get path(): string | null {
    return this.filePath;
  }

  record(
    partial: Omit<TraceEvent, 'ts' | 'runId'> & { ts?: string },
  ): TraceEvent {
    const event: TraceEvent = {
      ts: partial.ts ?? new Date().toISOString(),
      runId: this.runId,
      agent: partial.agent,
      type: partial.type,
      tool: partial.tool,
      durationMs: partial.durationMs,
      ok: partial.ok,
      summary: partial.summary,
      detail: partial.detail,
    };
    this.events.push(event);
    console.error(
      `[trace] ${event.ts} agent=${event.agent} type=${event.type}` +
        (event.tool ? ` tool=${event.tool}` : '') +
        (event.durationMs !== undefined ? ` ${event.durationMs}ms` : '') +
        (event.summary ? ` — ${event.summary}` : ''),
    );
    return event;
  }

  async flush(): Promise<string> {
    await fs.mkdir(TRACE_DIR, { recursive: true });
    const filePath = path.join(TRACE_DIR, `${this.runId}.ndjson`);
    const body = this.events.map((e) => JSON.stringify(e)).join('\n') + '\n';
    await fs.writeFile(filePath, body, 'utf8');
    this.filePath = filePath;
    return filePath;
  }
}

export function getActiveTrace(): TraceRun | undefined {
  return storage.getStore();
}

export async function withTraceRun<T>(
  task: string,
  fn: (trace: TraceRun) => Promise<T>,
): Promise<{ result: T; trace: TraceRun }> {
  const trace = new TraceRun();
  trace.record({
    agent: 'system',
    type: 'run_start',
    summary: summarize(task, 160),
  });

  try {
    const result = await storage.run(trace, () => fn(trace));
    trace.record({ agent: 'system', type: 'run_end', ok: true });
    await trace.flush();
    return { result, trace };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    trace.record({
      agent: 'system',
      type: 'error',
      ok: false,
      summary: message,
    });
    await trace.flush().catch(() => undefined);
    throw error;
  }
}

/**
 * Wrap any external tool call (Tavily, MCP, …) with start/end + duration.
 * Same spirit as Week 4 hooks, plus agent identity.
 */
export async function tracedToolCall<T>(options: {
  agent: TraceAgent;
  tool: string;
  args: unknown;
  execute: () => Promise<T>;
  summarizeResult?: (result: T) => string;
}): Promise<T> {
  const trace = getActiveTrace();
  const started = Date.now();

  trace?.record({
    agent: options.agent,
    type: 'tool_call_start',
    tool: options.tool,
    summary: summarize(options.args),
    detail: { args: options.args },
  });

  try {
    const result = await options.execute();
    const durationMs = Date.now() - started;
    trace?.record({
      agent: options.agent,
      type: 'tool_call_end',
      tool: options.tool,
      durationMs,
      ok: true,
      summary: options.summarizeResult
        ? options.summarizeResult(result)
        : summarize(result),
    });
    return result;
  } catch (error) {
    const durationMs = Date.now() - started;
    const message = error instanceof Error ? error.message : String(error);
    trace?.record({
      agent: options.agent,
      type: 'tool_call_end',
      tool: options.tool,
      durationMs,
      ok: false,
      summary: message,
    });
    throw error;
  }
}
