import { ApplicationStatus } from '@prisma/client';
import { z } from 'zod';

export const applicationStatusSchema = z.enum([
  ApplicationStatus.APPLIED,
  ApplicationStatus.INTERVIEWING,
  ApplicationStatus.OFFER,
  ApplicationStatus.REJECTED,
]);

const companyIdSchema = z.string().trim().min(1, 'companyId is required');
const companyNameSchema = z
  .string()
  .trim()
  .min(1, 'companyName is required')
  .max(200);

export const createApplicationSchema = z
  .object({
    companyId: companyIdSchema.optional(),
    companyName: companyNameSchema.optional(),
    role: z.string().trim().min(1, 'Role is required').max(200),
    status: applicationStatusSchema
      .optional()
      .default(ApplicationStatus.APPLIED),
    appliedDate: z.coerce.date({
      error: 'appliedDate must be a valid date',
    }),
    notes: z.string().trim().max(5000).optional().nullable(),
  })
  .superRefine((value, ctx) => {
    const hasId = Boolean(value.companyId);
    const hasName = Boolean(value.companyName);

    if (!hasId && !hasName) {
      ctx.addIssue({
        code: 'custom',
        message: 'Provide either companyId or companyName.',
        path: ['companyName'],
      });
    }

    if (hasId && hasName) {
      ctx.addIssue({
        code: 'custom',
        message: 'Provide companyId or companyName, not both.',
        path: ['companyId'],
      });
    }
  });

export const updateApplicationSchema = z
  .object({
    companyId: companyIdSchema.optional(),
    companyName: companyNameSchema.optional(),
    role: z.string().trim().min(1, 'Role is required').max(200).optional(),
    status: applicationStatusSchema.optional(),
    appliedDate: z.coerce
      .date({
        error: 'appliedDate must be a valid date',
      })
      .optional(),
    notes: z.string().trim().max(5000).optional().nullable(),
  })
  .superRefine((value, ctx) => {
    const hasId = Boolean(value.companyId);
    const hasName = Boolean(value.companyName);

    if (hasId && hasName) {
      ctx.addIssue({
        code: 'custom',
        message: 'Provide companyId or companyName, not both.',
        path: ['companyId'],
      });
    }

    const hasAnyField =
      value.companyId !== undefined ||
      value.companyName !== undefined ||
      value.role !== undefined ||
      value.status !== undefined ||
      value.appliedDate !== undefined ||
      value.notes !== undefined;

    if (!hasAnyField) {
      ctx.addIssue({
        code: 'custom',
        message: 'At least one field is required for update.',
      });
    }
  });

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>;
