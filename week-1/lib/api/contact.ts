import type { ContactFormValues } from '@/lib/schemas/contact';

export class ContactApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ContactApiError';
  }
}

interface ContactErrorBody {
  error?: string;
}

/**
 * POSTs validated contact form values to the Next.js Route Handler.
 */
export async function submitContact(values: ContactFormValues): Promise<void> {
  const response = await fetch('/api/contact', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(values),
  });

  if (!response.ok) {
    let message = 'Something went wrong. Please try again.';

    try {
      const data = (await response.json()) as ContactErrorBody;
      if (typeof data.error === 'string' && data.error.length > 0) {
        message = data.error;
      }
    } catch {
      // Keep the generic message when the body isn't JSON.
    }

    throw new ContactApiError(message);
  }
}
