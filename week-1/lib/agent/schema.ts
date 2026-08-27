import { z } from 'zod';

export const uploadedFileRefSchema = z.object({
  reference: z
    .string()
    .trim()
    .regex(/^file_[a-f0-9]+$/i, 'Invalid file reference'),
  fileName: z.string().trim().min(1).max(255),
});

export const agentRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'message is required')
    .max(4000, 'message must be at most 4000 characters'),
  sessionId: z.string().trim().min(1).max(64).optional(),
  uploadedFiles: z.array(uploadedFileRefSchema).max(10).optional(),
});

export type AgentRequest = z.infer<typeof agentRequestSchema>;
export type UploadedFileRef = z.infer<typeof uploadedFileRefSchema>;
