import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { ContactForm } from '@/components/contact-form';

describe('ContactForm', () => {
  it('renders name, email, and message fields', () => {
    render(<ContactForm />);

    expect(screen.getByLabelText(/name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/message/i)).toBeInTheDocument();
  });

  it('shows validation errors when submitting an empty form', async () => {
    render(<ContactForm />);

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
    render(<ContactForm />);

    await user.type(screen.getByLabelText(/name/i), 'Ada Lovelace');
    await user.type(screen.getByLabelText(/email/i), 'ada@example.com');
    await user.type(
      screen.getByLabelText(/message/i),
      'Looking forward to working with the team.',
    );

    const submitButton = screen.getByRole('button', { name: /send message/i });
    await waitFor(() => {
      expect(submitButton).toBeEnabled();
    });

    await user.click(submitButton);

    expect(
      await screen.findByText('Message sent', {}, { timeout: 2000 }),
    ).toBeInTheDocument();
    expect(screen.getByText(/this is a mock submission/i)).toBeInTheDocument();
  });
});
