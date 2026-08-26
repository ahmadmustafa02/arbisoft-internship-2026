'use client';

import { useState, type FormEvent } from 'react';

import type { AgentStreamEvent, ToolCallRecord } from '@/lib/agent/types';

function statusLabel(event: AgentStreamEvent): string {
  switch (event.type) {
    case 'thinking':
      return `Thinking… (step ${event.iteration})`;
    case 'tool_call': {
      if (
        event.name === 'search_web' &&
        typeof event.args === 'object' &&
        event.args !== null &&
        'query' in event.args &&
        typeof (event.args as { query: unknown }).query === 'string'
      ) {
        return `Searching for “${(event.args as { query: string }).query}”…`;
      }
      return `Calling ${event.name}…`;
    }
    case 'tool_result':
      return `Got results from ${event.name}, thinking…`;
    case 'final_answer':
      return 'Done.';
    case 'error':
      return event.message;
    default:
      return 'Working…';
  }
}

export function AgentPanel() {
  const [message, setMessage] = useState('');
  const [answer, setAnswer] = useState<string | null>(null);
  const [toolCalls, setToolCalls] = useState<ToolCallRecord[]>([]);
  const [iterations, setIterations] = useState<number | null>(null);
  const [statusLog, setStatusLog] = useState<string[]>([]);
  const [liveStatus, setLiveStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  function appendStatus(line: string): void {
    setLiveStatus(line);
    setStatusLog((prev) => [...prev, line]);
  }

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
    setStatusLog([]);
    setLiveStatus(null);

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed }),
      });

      const contentType = response.headers.get('content-type') ?? '';

      // Pre-stream JSON errors (validation / config).
      if (!response.ok || !contentType.includes('ndjson')) {
        const body: unknown = await response.json().catch(() => null);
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

      if (!response.body) {
        setError('No response stream from agent.');
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let sawFinal = false;
      let streamError: string | null = null;

      const handleEvent = (event: AgentStreamEvent): void => {
        appendStatus(statusLabel(event));
        if (event.type === 'final_answer') {
          sawFinal = true;
          setAnswer(event.answer);
          setToolCalls(event.toolCalls);
          setIterations(event.iterations);
        } else if (event.type === 'error') {
          streamError = event.message;
          setError(event.message);
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          const trimmedLine = line.trim();
          if (!trimmedLine) {
            continue;
          }

          try {
            handleEvent(JSON.parse(trimmedLine) as AgentStreamEvent);
          } catch {
            // skip malformed line
          }
        }
      }

      const trailing = buffer.trim();
      if (trailing) {
        try {
          handleEvent(JSON.parse(trailing) as AgentStreamEvent);
        } catch {
          // ignore incomplete trailing junk
        }
      }

      if (!sawFinal && !streamError) {
        setError('Agent stream ended without a final answer.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
      setLiveStatus(null);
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
          {isLoading ? 'Running…' : 'Ask agent'}
        </button>
      </form>

      {(isLoading || statusLog.length > 0) && (
        <section
          className="flex max-w-2xl flex-col gap-2"
          aria-live="polite"
          aria-label="Agent progress"
        >
          <h2 className="text-lg font-semibold tracking-tight">Progress</h2>
          {liveStatus ? (
            <p className="text-sm font-medium text-foreground">{liveStatus}</p>
          ) : null}
          <ol className="list-decimal space-y-1 pl-5 text-sm text-foreground/70">
            {statusLog.map((line, index) => (
              <li key={`${index}-${line}`}>{line}</li>
            ))}
          </ol>
        </section>
      )}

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
