import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { Provider } from 'react-redux';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ContactForm } from '@/components/contact-form';
import { ToastProvider } from '@/components/toast-context';
import { CONTACT_LIMITS } from '@/lib/schemas/contact';
import { makeStore } from '@/lib/store/store';

function renderWithProviders(ui: ReactElement) {
  const store = makeStore();

  return render(
    <Provider store={store}>
      <ToastProvider>{ui}</ToastProvider>
    </Provider>,
  );
}

async function fillValidForm(
  user: ReturnType<typeof userEvent.setup>,
  overrides?: Partial<{ name: string; email: string; message: string }>,
): Promise<void> {
  await user.type(
    screen.getByLabelText(/name/i),
    overrides?.name ?? 'Ada Lovelace',
  );
  await user.type(
    screen.getByLabelText(/email/i),
    overrides?.email ?? 'ada@example.com',
  );
  await user.type(
    screen.getByLabelText(/message/i),
    overrides?.message ?? 'Looking forward to working with the team.',
  );
}

describe('ContactForm', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ ok: true, message: 'ok' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('renders name, email, and message fields', () => {
    renderWithProviders(<ContactForm />);

    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/message/i)).toBeInTheDocument();
  });

  it('shows validation errors when submitting an empty form', async () => {
    renderWithProviders(<ContactForm />);

    const form = screen.getByRole('form', { name: /contact form/i });
    const submitButton = screen.getByRole('button', { name: /send message/i });

    expect(submitButton).toBeDisabled();

    // Submit is disabled while invalid; fire submit on the form to exercise
    // the same validation path a user would hit after filling fields.
    fireEvent.submit(form);

    expect(await screen.findByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Message is required')).toBeInTheDocument();
  });

  it('submits successfully when all fields are filled with valid input', async () => {
    const user = userEvent.setup();
    renderWithProviders(<ContactForm />);

    await fillValidForm(user);

    const submitButton = screen.getByRole('button', { name: /send message/i });
    await waitFor(() => {
      expect(submitButton).toBeEnabled();
    });

    await user.click(submitButton);

    expect(await screen.findByText('Message sent')).toBeInTheDocument();
    expect(
      screen.getByText(/accepted by the contact api/i),
    ).toBeInTheDocument();

    const request = vi.mocked(fetch).mock.calls[0]?.[0];
    expect(request).toBeInstanceOf(Request);
    expect((request as Request).url).toMatch(/\/api\/contact$/);
    expect((request as Request).method).toBe('POST');
  });

  it('shows an error message when the API request fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            error: 'Simulated server failure. Please try again.',
          }),
          {
            status: 502,
            headers: { 'Content-Type': 'application/json' },
          },
        ),
      ),
    );

    const user = userEvent.setup();
    renderWithProviders(<ContactForm />);

    await fillValidForm(user, { email: 'fail@example.com' });

    const submitButton = screen.getByRole('button', { name: /send message/i });
    await waitFor(() => {
      expect(submitButton).toBeEnabled();
    });

    await user.click(submitButton);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent(
      'Simulated server failure. Please try again.',
    );
    expect(screen.queryByText('Message sent')).not.toBeInTheDocument();
  });

  it('shows a pending state on the submit button while the request is in flight', async () => {
    let resolveFetch!: (value: Response) => void;

    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            resolveFetch = resolve;
          }),
      ),
    );

    const user = userEvent.setup();
    renderWithProviders(<ContactForm />);

    await fillValidForm(user);

    const submitButton = screen.getByRole('button', { name: /send message/i });
    await waitFor(() => {
      expect(submitButton).toBeEnabled();
    });

    await user.click(submitButton);

    expect(
      await screen.findByRole('button', { name: /sending/i }),
    ).toBeDisabled();

    resolveFetch(
      new Response(JSON.stringify({ ok: true, message: 'ok' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    expect(await screen.findByText('Message sent')).toBeInTheDocument();
  });

  it('treats whitespace-only fields as empty and shows required errors', async () => {
    renderWithProviders(<ContactForm />);

    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: '   ' },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: '   ' },
    });
    fireEvent.change(screen.getByLabelText(/message/i), {
      target: { value: '   ' },
    });

    fireEvent.submit(screen.getByRole('form', { name: /contact form/i }));

    expect(await screen.findByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Message is required')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /send message/i }),
    ).toBeDisabled();
  });

  it('accepts a long message within the max length without errors', async () => {
    const user = userEvent.setup();
    const longMessage = 'a'.repeat(500);

    renderWithProviders(<ContactForm />);

    await user.type(screen.getByLabelText(/name/i), 'Ada Lovelace');
    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    fireEvent.change(screen.getByLabelText(/message/i), {
      target: { value: longMessage },
    });

    const submitButton = screen.getByRole('button', { name: /send message/i });
    await waitFor(() => {
      expect(submitButton).toBeEnabled();
    });

    await user.click(submitButton);

    expect(await screen.findByText('Message sent')).toBeInTheDocument();
    expect(screen.queryByText(/must be at most/i)).not.toBeInTheDocument();

    const request = vi.mocked(fetch).mock.calls[0]?.[0];
    expect(request).toBeInstanceOf(Request);
    expect((request as Request).url).toMatch(/\/api\/contact$/);
    expect((request as Request).method).toBe('POST');
    await expect((request as Request).clone().text()).resolves.toBe(
      JSON.stringify({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        message: longMessage,
      }),
    );
  });

  it('rejects a message longer than the max length', async () => {
    renderWithProviders(<ContactForm />);

    fireEvent.change(screen.getByLabelText(/name/i), {
      target: { value: 'Ada Lovelace' },
    });
    fireEvent.change(screen.getByLabelText(/email/i), {
      target: { value: 'ada@example.com' },
    });
    fireEvent.change(screen.getByLabelText(/message/i), {
      target: { value: 'a'.repeat(CONTACT_LIMITS.message + 1) },
    });

    expect(
      await screen.findByText(
        `Message must be at most ${CONTACT_LIMITS.message} characters`,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /send message/i }),
    ).toBeDisabled();
  });

  it.each(['test@', '@test.com', 'test @test.com'])(
    'shows Invalid email for malformed address: %s',
    async (email) => {
      renderWithProviders(<ContactForm />);

      fireEvent.change(screen.getByLabelText(/email/i), {
        target: { value: email },
      });

      expect(await screen.findByText('Invalid email')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /send message/i }),
      ).toBeDisabled();
    },
  );
});
