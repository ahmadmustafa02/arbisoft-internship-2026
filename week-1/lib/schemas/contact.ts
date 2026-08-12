import { z } from 'zod';

/**
 * Shared field limits for client + server validation.
 * The Route Handler imports this same schema, so limits stay in sync.
 */
export const CONTACT_LIMITS = {
  name: 100,
  email: 254,
  message: 1000,
} as const;

/**
 * Contact form validation schema.
 * Required checks run before format checks so an empty email
 * shows "Email is required" instead of "Invalid email".
 * `.trim()` ensures whitespace-only values fail as empty.
 */
export const contactFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(
      CONTACT_LIMITS.name,
      `Name must be at most ${CONTACT_LIMITS.name} characters`,
    ),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .max(
      CONTACT_LIMITS.email,
      `Email must be at most ${CONTACT_LIMITS.email} characters`,
    )
    .email('Invalid email'),
  message: z
    .string()
    .trim()
    .min(1, 'Message is required')
    .max(
      CONTACT_LIMITS.message,
      `Message must be at most ${CONTACT_LIMITS.message} characters`,
    ),
});

export type ContactFormValues = z.infer<typeof contactFormSchema>;
