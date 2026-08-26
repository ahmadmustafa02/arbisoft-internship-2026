import type {
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from 'openai/resources/chat/completions';

import { getGroqClient, getGroqModel } from '@/lib/agent/llm';
import { getTool, listTools } from '@/lib/agent/tools';
import {
  AgentLoopError,
  type AgentResponse,
  type ToolCallRecord,
} from '@/lib/agent/types';

/** Hard stop so a runaway model cannot loop tools forever (cost + hung requests). */
export const MAX_AGENT_ITERATIONS = 6;

const SYSTEM_PROMPT = `You are a careful research assistant with access to a web search tool.

Rules:
- Use search_web when you need current or verifiable facts.
- For multi-hop questions, search step by step: use earlier results to form the next query.
- Do not invent URLs or citations.
- When you have enough evidence, answer clearly in plain language without calling more tools.
- Keep answers concise but complete.`;

function toChatTools(): ChatCompletionTool[] {
  return listTools().map((tool) => ({
    type: 'function' as const,
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  }));
}

async function executeRegisteredTool(
  name: string,
  rawArgs: string,
): Promise<{ ok: true; args: unknown; result: unknown } | { ok: false; error: string }> {
  const tool = getTool(name);
  if (!tool) {
    return {
      ok: false,
      error: `Unknown tool "${name}". Available tools: ${listTools()
        .map((t) => t.name)
        .join(', ')}.`,
    };
  }

  let parsedJson: unknown;
  try {
    parsedJson = rawArgs.trim() ? JSON.parse(rawArgs) : {};
  } catch {
    return {
      ok: false,
      error: `Invalid JSON arguments for tool "${name}".`,
    };
  }

  const validated = tool.inputSchema.safeParse(parsedJson);
  if (!validated.success) {
    return {
      ok: false,
      error: `Invalid arguments for tool "${name}": ${validated.error.message}`,
    };
  }

  try {
    const result = await tool.execute(validated.data);
    return { ok: true, args: validated.data, result };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Tool execution failed.';
    return { ok: false, error: message };
  }
}

/**
 * Think → act → observe loop against Groq tool calling.
 * Stops when the model returns a final text answer (no tool_calls),
 * or when MAX_AGENT_ITERATIONS is reached.
 */
export async function runAgentLoop(userMessage: string): Promise<AgentResponse> {
  const client = getGroqClient();
  const tools = toChatTools();
  const toolCalls: ToolCallRecord[] = [];

  const messages: ChatCompletionMessageParam[] = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: userMessage },
  ];

  for (let iteration = 1; iteration <= MAX_AGENT_ITERATIONS; iteration += 1) {
    let completion;
    try {
      completion = await client.chat.completions.create({
        model: getGroqModel(),
        messages,
        tools,
        tool_choice: 'auto',
        temperature: 0.2,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'LLM request failed.';
      throw new AgentLoopError(`Groq chat completion failed: ${message}`);
    }

    const choice = completion.choices[0]?.message;
    if (!choice) {
      throw new AgentLoopError('Groq returned an empty completion.');
    }

    const assistantToolCalls = choice.tool_calls ?? [];

    if (assistantToolCalls.length === 0) {
      const answer = choice.content?.trim() ?? '';
      if (!answer) {
        throw new AgentLoopError('Model returned an empty final answer.');
      }
      return { answer, toolCalls, iterations: iteration };
    }

    messages.push({
      role: 'assistant',
      content: choice.content ?? null,
      tool_calls: assistantToolCalls,
    });

    for (const call of assistantToolCalls) {
      if (call.type !== 'function') {
        continue;
      }

      const execution = await executeRegisteredTool(
        call.function.name,
        call.function.arguments,
      );

      if (execution.ok) {
        toolCalls.push({
          name: call.function.name,
          args: execution.args,
          result: execution.result,
        });
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: JSON.stringify(execution.result),
        });
      } else {
        toolCalls.push({
          name: call.function.name,
          args: call.function.arguments,
          result: { error: execution.error },
        });
        messages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: JSON.stringify({ error: execution.error }),
        });
      }
    }
  }

  throw new AgentLoopError(
    `Agent stopped after ${MAX_AGENT_ITERATIONS} iterations without a final answer.`,
  );
}
