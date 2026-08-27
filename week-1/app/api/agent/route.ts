import { assertGroqConfigured } from '@/lib/agent/llm';
import { runAgentLoop } from '@/lib/agent/loop';
import { agentRequestSchema } from '@/lib/agent/schema';
import { AgentConfigError, AgentLoopError } from '@/lib/agent/types';
import { jsonError } from '@/lib/api/errors';

export const runtime = 'nodejs';
export const maxDuration = 60;

const encoder = new TextEncoder();

function encodeNdjsonLine(value: unknown): Uint8Array {
  return encoder.encode(`${JSON.stringify(value)}\n`);
}

/**
 * POST /api/agent
 * Streams NDJSON events while the research loop runs
 * (thinking → tool_call → tool_log → tool_result → final_answer | error).
 */
export async function POST(request: Request): Promise<Response> {
  try {
    assertGroqConfigured();
  } catch (error) {
    if (error instanceof AgentConfigError) {
      console.error(error.message);
      return jsonError('Agent request failed.', 500);
    }
    throw error;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError('Invalid JSON body.', 400);
  }

  const parsed = agentRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      'Validation failed.',
      400,
      parsed.error.flatten().fieldErrors,
    );
  }

  const { message: userMessage, sessionId, uploadedFiles } = parsed.data;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: unknown): void => {
        controller.enqueue(encodeNdjsonLine(event));
      };

      try {
        await runAgentLoop({
          userMessage,
          sessionId,
          uploadedFiles,
          onEvent: (event) => {
            send(event);
          },
        });
      } catch (error) {
        console.error(error);
        send({
          type: 'error',
          message:
            error instanceof AgentLoopError || error instanceof AgentConfigError
              ? 'Agent request failed.'
              : 'Agent request failed.',
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    },
  });
}
