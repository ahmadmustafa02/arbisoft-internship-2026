import { z } from 'zod';

export const workerNameSchema = z.enum([
  'search_worker',
  'applications_worker',
]);

export type WorkerName = z.infer<typeof workerNameSchema>;

/**
 * Supervisor plan: which workers to run and with what args.
 * The supervisor LLM must only choose from known workers — never invent data.
 */
export const supervisorPlanSchema = z
  .object({
    rationale: z.string().trim().min(1).max(500),
    workers: z.array(workerNameSchema).min(1).max(2),
    searchQuery: z.string().trim().min(1).max(300).optional(),
    listApplications: z.boolean().optional(),
    applicationId: z.string().trim().min(1).max(64).optional(),
  })
  .superRefine((plan, ctx) => {
    if (plan.workers.includes('search_worker') && !plan.searchQuery) {
      ctx.addIssue({
        code: 'custom',
        message: 'searchQuery required when search_worker is selected',
        path: ['searchQuery'],
      });
    }
    if (
      plan.workers.includes('applications_worker') &&
      !plan.listApplications &&
      !plan.applicationId
    ) {
      ctx.addIssue({
        code: 'custom',
        message:
          'listApplications and/or applicationId required when applications_worker is selected',
        path: ['applicationId'],
      });
    }
  });

export type SupervisorPlan = z.infer<typeof supervisorPlanSchema>;

export type SupervisorRunResult = {
  task: string;
  plan: SupervisorPlan;
  workerResults: unknown[];
  answer: string;
  trace?: {
    runId: string;
    path: string | null;
    events: unknown[];
  };
};

