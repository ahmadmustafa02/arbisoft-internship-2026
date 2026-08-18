import { z } from 'zod';

export const createInterviewSchema = z.object({
  round: z.string().trim().min(1, 'Round is required').max(200),
  scheduledDate: z.coerce.date({
    error: 'scheduledDate must be a valid date',
  }),
  notes: z.string().trim().max(5000).optional().nullable(),
});

export const updateInterviewSchema = z
  .object({
    round: z.string().trim().min(1, 'Round is required').max(200).optional(),
    scheduledDate: z.coerce
      .date({
        error: 'scheduledDate must be a valid date',
      })
      .optional(),
    notes: z.string().trim().max(5000).optional().nullable(),
  })
  .refine(
    (value) =>
      value.round !== undefined ||
      value.scheduledDate !== undefined ||
      value.notes !== undefined,
    { message: 'At least one field is required for update.' },
  );

export type CreateInterviewInput = z.infer<typeof createInterviewSchema>;
export type UpdateInterviewInput = z.infer<typeof updateInterviewSchema>;
