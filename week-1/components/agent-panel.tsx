'use client';

import { useState, type FormEvent } from 'react';

interface ToolCallView {
  name: string;
  args: unknown;
  result: unknown;
}

interface AgentSuccessBody {
  answer: string;
  toolCalls: ToolCallView[];
  iterations?: number;
}

export function AgentPanel() {
  const [message, setMessage] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [toolCalls, setToolCalls] = useState<ToolCallView[]>([]);
  const [iterations, setIterations] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed || isLoading) {
      return;
    }

    setIsLoading(true);
    setError(null);
    setAnswer(null);
    setToolCalls([]);
    setIterations(null);

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed }),
      });

      const body: unknown = await response.json().catch(() => null);

      if (!response.ok) {
        const apiError =
          typeof body === 'object' &&
          body !== null &&
          'error' in body &&
          typeof (body as { error: unknown }).error === 'string'
            ? (body as { error: string }).error
            : 'Request failed.';
        setError(apiError);
        return;
      }

      const success = body as AgentSuccessBody;
      setAnswer(success.answer);
      setToolCalls(Array.isArray(success.toolCalls) ? success.toolCalls : []);
      setIterations(
        typeof success.iterations === 'number' ? success.iterations : null,
      );
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <form
        onSubmit={onSubmit}
        className="flex w-full max-w-2xl flex-col gap-4"
        aria-label="Research agent"
      >
        <label htmlFor="agent-message" className="text-sm font-medium">
          Question
        </label>
        <textarea
          id="agent-message"
          rows={4}
          value={message}
          onChange={(event) => {
            setMessage(event.target.value);
          }}
          placeholder="Ask a research question…"
          className="resize-y rounded-md border border-black/15 bg-background px-3 py-2 text-sm outline-none focus:border-foreground dark:border-white/20"
        />
        <button
          type="submit"
          disabled={isLoading || message.trim().length === 0}
          className="w-fit rounded-full bg-foreground px-5 py-3 text-sm font-medium text-background transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isLoading ? 'Thinking…' : 'Ask agent'}
        </button>
      </form>

      {error ? (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </p>
      ) : null}

      {answer ? (
        <section className="flex max-w-2xl flex-col gap-3" aria-live="polite">
          <h2 className="text-lg font-semibold tracking-tight">Answer</h2>
          {iterations !== null ? (
            <p className="text-xs text-foreground/50">
              Completed in {iterations} loop iteration(s) · {toolCalls.length}{' '}
              tool call(s)
            </p>
          ) : null}
          <p className="whitespace-pre-wrap text-base leading-7 text-foreground/80">
            {answer}
          </p>
        </section>
      ) : null}

      {toolCalls.length > 0 ? (
        <section className="flex max-w-2xl flex-col gap-3">
          <h2 className="text-lg font-semibold tracking-tight">Tool calls</h2>
          <pre className="overflow-x-auto rounded-md border border-black/10 bg-black/[.03] p-3 text-xs leading-5 dark:border-white/10 dark:bg-white/[.04]">
            {JSON.stringify(toolCalls, null, 2)}
          </pre>
        </section>
      ) : null}
    </div>
  );
}
