import { prisma } from '@/lib/prisma';

export interface BeforeToolCallInput {
  sessionId: string;
  name: string;
  args: unknown;
}

export interface AfterToolCallInput {
  sessionId: string;
  name: string;
  args: unknown;
  resultSummary?: string;
  error?: string;
  durationMs: number;
  startedAt: Date;
}

export interface ToolHookLogResult {
  id: string;
  createdAt: Date;
  durationMs: number;
  startedAt: Date;
  summary: string;
  error?: string;
}

function safeArgsJson(args: unknown): string {
  try {
    const raw = JSON.stringify(args);
    return raw.length > 2000 ? `${raw.slice(0, 1999)}…` : raw;
  } catch {
    return '"[unserializable args]"';
  }
}

/**
 * Pre-hook: runs before any tool execute.
 */
export async function beforeToolCall(
  input: BeforeToolCallInput,
): Promise<void> {
  console.info('[agent:beforeTool]', {
    at: new Date().toISOString(),
    sessionId: input.sessionId,
    tool: input.name,
    args: input.args,
  });
}

/**
 * Post-hook: persists ToolCallLog and mirrors to console.
 */
export async function afterToolCall(
  input: AfterToolCallInput,
): Promise<ToolHookLogResult> {
  console.info('[agent:afterTool]', {
    at: input.startedAt.toISOString(),
    sessionId: input.sessionId,
    tool: input.name,
    durationMs: input.durationMs,
    error: input.error ?? null,
  });

  const row = await prisma.toolCallLog.create({
    data: {
      sessionId: input.sessionId,
      toolName: input.name,
      argsJson: safeArgsJson(input.args),
      resultSummary: input.resultSummary ?? null,
      error: input.error ?? null,
      durationMs: input.durationMs,
      createdAt: input.startedAt,
    },
    select: { id: true, createdAt: true },
  });

  return {
    id: row.id,
    createdAt: row.createdAt,
    durationMs: input.durationMs,
    startedAt: input.startedAt,
    summary: input.resultSummary ?? input.error ?? '',
    error: input.error,
  };
}

/**
 * Single wrapper used by the agent loop for every tool — no per-tool duplication.
 */
export async function runWithToolHooks<T>(options: {
  sessionId: string;
  name: string;
  args: unknown;
  summarize: (value: T) => { summary: string; error?: string };
  run: () => Promise<T>;
}): Promise<{ value: T; log: ToolHookLogResult }> {
  await beforeToolCall({
    sessionId: options.sessionId,
    name: options.name,
    args: options.args,
  });

  const startedAt = new Date();
  const t0 = Date.now();

  try {
    const value = await options.run();
    const durationMs = Date.now() - t0;
    const { summary, error } = options.summarize(value);
    const log = await afterToolCall({
      sessionId: options.sessionId,
      name: options.name,
      args: options.args,
      resultSummary: summary,
      error,
      durationMs,
      startedAt,
    });
    return { value, log };
  } catch (error) {
    const durationMs = Date.now() - t0;
    const message =
      error instanceof Error ? error.message : 'Tool execution failed.';
    await afterToolCall({
      sessionId: options.sessionId,
      name: options.name,
      args: options.args,
      error: message,
      durationMs,
      startedAt,
    });
    throw error;
  }
}
