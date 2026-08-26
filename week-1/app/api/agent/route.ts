import { NextResponse } from 'next/server';

import { assertGroqConfigured } from '@/lib/agent/llm';
import { runAgentLoop } from '@/lib/agent/loop';
import { agentRequestSchema } from '@/lib/agent/schema';
import { AgentConfigError, AgentLoopError } from '@/lib/agent/types';
import { handleRouteError, jsonError } from '@/lib/api/errors';

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * POST /api/agent
 * Runs the research agent loop (Groq + search_web) for a single user message.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    assertGroqConfigured();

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

    const result = await runAgentLoop(parsed.data.message);

    return NextResponse.json({
      answer: result.answer,
      toolCalls: result.toolCalls,
      iterations: result.iterations,
    });
  } catch (error) {
    if (error instanceof AgentConfigError || error instanceof AgentLoopError) {
      console.error(error.message);
      return jsonError('Agent request failed.', 500);
    }
    return handleRouteError(error);
  }
}
