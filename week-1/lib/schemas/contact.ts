import { z } from 'zod';

/**
 * Contact form validation schema.
 * Required checks run before format checks so an empty email
 * shows "Email is required" instead of "Invalid email".
 */
export const contactFormSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  email: z.string().trim().min(1, 'Email is required').email('Invalid email'),
  message: z.string().trim().min(1, 'Message is required'),
});

export type ContactFormValues = z.infer<typeof contactFormSchema>;
