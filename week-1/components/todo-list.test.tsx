import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { Provider } from 'react-redux';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { TodoList } from '@/components/todo-list';
import { ToastProvider } from '@/components/toast-context';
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

function isTodosListGet(input: RequestInfo | URL): boolean {
  const request = getRequest(input);
  return (
    request.method === 'GET' &&
    request.url.includes('/api/todos') &&
    !/\/api\/todos\/[^/]+$/.test(new URL(request.url).pathname)
  );
}

function countTodosListGets(fetchMock: ReturnType<typeof vi.fn>): number {
  return fetchMock.mock.calls.filter((call) => {
    const input = call[0] as RequestInfo | URL;
    return isTodosListGet(input);
  }).length;
}

function renderWithProviders(ui: ReactElement) {
  const store = makeStore();
  return render(
    <Provider store={store}>
      <ToastProvider>{ui}</ToastProvider>
    </Provider>,
  );
}

describe('TodoList optimistic updates + tag invalidation', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('shows a newly added todo immediately before the server responds', async () => {
    const list: Todo[] = [];
    let resolveAdd!: (value: Response) => void;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const request = getRequest(input);

        if (isTodosListGet(request)) {
          return jsonResponse([...list]);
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

    const created: Todo = { id: '99', text: 'Buy milk', completed: false };
    list.push(created);
    resolveAdd(jsonResponse(created, 201));

    await waitFor(() => {
      expect(screen.getByText('Buy milk')).toBeInTheDocument();
    });
  });

  it('rolls back an optimistic add when the server returns an error', async () => {
    const list: Todo[] = [];
    let resolveAdd!: (value: Response) => void;

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const request = getRequest(input);

        if (isTodosListGet(request)) {
          return jsonResponse([...list]);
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
    expect(
      await screen.findByText(/couldn't add todo, please try again/i),
    ).toBeInTheDocument();
  });

  it('refetches the todo list after a successful add via tag invalidation', async () => {
    const list: Todo[] = [];
    let resolveAdd!: (value: Response) => void;

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const request = getRequest(input);

      if (isTodosListGet(request)) {
        return jsonResponse([...list]);
      }

      if (request.url.includes('/api/todos') && request.method === 'POST') {
        return new Promise<Response>((resolve) => {
          resolveAdd = resolve;
        });
      }

      return jsonResponse({ error: 'Unexpected request' }, 500);
    });

    vi.stubGlobal('fetch', fetchMock);

    const user = userEvent.setup();
    renderWithProviders(<TodoList />);

    await waitFor(() => {
      expect(screen.getByText(/no todos yet/i)).toBeInTheDocument();
    });

    const getCallsBeforeAdd = countTodosListGets(fetchMock);

    await user.type(screen.getByLabelText(/new todo/i), 'Cached via tags');
    await user.click(screen.getByRole('button', { name: /^add$/i }));

    expect(await screen.findByText('Cached via tags')).toBeInTheDocument();

    const created: Todo = {
      id: '42',
      text: 'Cached via tags',
      completed: false,
    };
    list.push(created);
    resolveAdd(jsonResponse(created, 201));

    await waitFor(() => {
      expect(countTodosListGets(fetchMock)).toBeGreaterThan(getCallsBeforeAdd);
    });

    expect(screen.getByText('Cached via tags')).toBeInTheDocument();
  });
});
