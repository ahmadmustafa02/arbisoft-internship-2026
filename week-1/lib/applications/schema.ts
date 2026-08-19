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

/**
 * Query-string schema for GET /api/applications.
 * Params arrive as strings; omitted values get defaults, invalid values 400.
 */
function queryInt(options: {
  defaultValue: number;
  min: number;
  max?: number;
  field: string;
}) {
  let schema = z.coerce
    .number()
    .int(`${options.field} must be an integer`)
    .min(options.min, `${options.field} must be >= ${options.min}`);

  if (options.max !== undefined) {
    schema = schema.max(
      options.max,
      `${options.field} must be <= ${options.max}`,
    );
  }

  return z.preprocess((value) => {
    if (value === undefined || value === null || value === '') {
      return options.defaultValue;
    }
    return value;
  }, schema);
}

export const listApplicationsQuerySchema = z.object({
  page: queryInt({ defaultValue: 1, min: 1, field: 'page' }),
  pageSize: queryInt({
    defaultValue: 10,
    min: 1,
    max: 50,
    field: 'pageSize',
  }),
  sortBy: z.preprocess(
    (value) =>
      value === undefined || value === null || value === ''
        ? 'appliedDate'
        : value,
    z.enum(['appliedDate', 'createdAt'], {
      error: 'sortBy must be appliedDate or createdAt',
    }),
  ),
  sortOrder: z.preprocess(
    (value) =>
      value === undefined || value === null || value === '' ? 'desc' : value,
    z.enum(['asc', 'desc'], {
      error: 'sortOrder must be asc or desc',
    }),
  ),
  status: applicationStatusSchema.optional(),
  /**
   * When true, list applications for every user.
   * Authorization (ADMIN-only) is enforced in the route handler.
   */
  all: z.preprocess((value) => {
    if (value === undefined || value === null || value === '') {
      return false;
    }
    if (value === 'true' || value === true) {
      return true;
    }
    if (value === 'false' || value === false) {
      return false;
    }
    return value;
  }, z.boolean()),
});

export type ListApplicationsQuery = z.infer<typeof listApplicationsQuerySchema>;
