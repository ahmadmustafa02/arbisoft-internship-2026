import { z } from 'zod';

export const agentRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'message is required')
    .max(4000, 'message must be at most 4000 characters'),
  sessionId: z.string().trim().min(1).max(64).optional(),
});

export type AgentRequest = z.infer<typeof agentRequestSchema>;
