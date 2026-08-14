import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TodoList } from '@/components/todo-list';
import { makeStore } from '@/lib/store/store';
import type { Todo } from '@/types/todo';

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function getRequest(input: RequestInfo | URL): Request {
  return input instanceof Request ? input : new Request(String(input));
}

function renderWithProviders(ui: ReactElement) {
  const store = makeStore();
  return render(<Provider store={store}>{ui}</Provider>);
}

describe('TodoList optimistic updates', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('shows a newly added todo immediately before the server responds', async () => {
    let resolveAdd!: (value: Response) => void;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const request = getRequest(input);

        if (
          request.url.includes('/api/todos') &&
          request.method === 'GET' &&
          !/\/api\/todos\/[^/]+$/.test(new URL(request.url).pathname)
        ) {
          return jsonResponse([] satisfies Todo[]);
        }

        if (request.url.includes('/api/todos') && request.method === 'POST') {
          return new Promise<Response>((resolve) => {
            resolveAdd = resolve;
          });
        }

        return jsonResponse({ error: 'Unexpected request' }, 500);
      }),
    );

    const user = userEvent.setup();
    renderWithProviders(<TodoList />);

    await waitFor(() => {
      expect(screen.getByText(/no todos yet/i)).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/new todo/i), 'Buy milk');
    await user.click(screen.getByRole('button', { name: /^add$/i }));

    // Optimistic: visible before the deferred POST resolves.
    expect(await screen.findByText('Buy milk')).toBeInTheDocument();

    resolveAdd(
      jsonResponse({ id: '99', text: 'Buy milk', completed: false }, 201),
    );

    await waitFor(() => {
      expect(screen.getByText('Buy milk')).toBeInTheDocument();
    });
  });

  it('rolls back an optimistic add when the server returns an error', async () => {
    let resolveAdd!: (value: Response) => void;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const request = getRequest(input);

        if (
          request.url.includes('/api/todos') &&
          request.method === 'GET' &&
          !/\/api\/todos\/[^/]+$/.test(new URL(request.url).pathname)
        ) {
          return jsonResponse([] satisfies Todo[]);
        }

        if (request.url.includes('/api/todos') && request.method === 'POST') {
          return new Promise<Response>((resolve) => {
            resolveAdd = resolve;
          });
        }

        return jsonResponse({ error: 'Unexpected request' }, 500);
      }),
    );

    const user = userEvent.setup();
    renderWithProviders(<TodoList />);

    await waitFor(() => {
      expect(screen.getByText(/no todos yet/i)).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/new todo/i), 'this will fail');
    await user.click(screen.getByRole('button', { name: /^add$/i }));

    expect(await screen.findByText('this will fail')).toBeInTheDocument();

    resolveAdd(
      jsonResponse(
        { error: 'Simulated server failure. Please try again.' },
        502,
      ),
    );

    await waitFor(() => {
      expect(screen.queryByText('this will fail')).not.toBeInTheDocument();
    });
    expect(
      await screen.findByText(/optimistic item was rolled back/i),
    ).toBeInTheDocument();
  });
});
