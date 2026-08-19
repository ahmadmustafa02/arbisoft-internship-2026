import { Role } from '@prisma/client';
import { z } from 'zod';

/** Shared password rules for signup (and documented for seed users). */
export const PASSWORD_MIN_LENGTH = 8;

export const passwordSchema = z
  .string()
  .min(
    PASSWORD_MIN_LENGTH,
    `Password must be at least ${PASSWORD_MIN_LENGTH} characters`,
  )
  .max(128, 'Password must be at most 128 characters')
  .regex(/[A-Za-z]/, 'Password must include at least one letter')
  .regex(/[0-9]/, 'Password must include at least one number');

export const signupSchema = z.object({
  email: z.email('Invalid email').trim().toLowerCase().max(254),
  name: z.string().trim().min(1, 'Name is required').max(100),
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: z.email('Invalid email').trim().toLowerCase().max(254),
  password: z.string().min(1, 'Password is required').max(128),
});

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

export const roleSchema = z.enum([Role.USER, Role.ADMIN]);
