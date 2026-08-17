import { ApplicationStatus } from '@prisma/client';
import { z } from 'zod';

export const applicationStatusSchema = z.enum([
  ApplicationStatus.APPLIED,
  ApplicationStatus.INTERVIEWING,
  ApplicationStatus.OFFER,
  ApplicationStatus.REJECTED,
]);

export const createApplicationSchema = z.object({
  company: z.string().trim().min(1, 'Company is required').max(200),
  role: z.string().trim().min(1, 'Role is required').max(200),
  status: applicationStatusSchema.optional().default(ApplicationStatus.APPLIED),
  appliedDate: z.coerce.date({
    error: 'appliedDate must be a valid date',
  }),
  notes: z.string().trim().max(5000).optional().nullable(),
});

export const updateApplicationSchema = z
  .object({
    company: z
      .string()
      .trim()
      .min(1, 'Company is required')
      .max(200)
      .optional(),
    role: z.string().trim().min(1, 'Role is required').max(200).optional(),
    status: applicationStatusSchema.optional(),
    appliedDate: z.coerce
      .date({
        error: 'appliedDate must be a valid date',
      })
      .optional(),
    notes: z.string().trim().max(5000).optional().nullable(),
  })
  .refine(
    (value) =>
      value.company !== undefined ||
      value.role !== undefined ||
      value.status !== undefined ||
      value.appliedDate !== undefined ||
      value.notes !== undefined,
    { message: 'At least one field is required for update.' },
  );

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>;
