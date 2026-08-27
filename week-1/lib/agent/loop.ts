import type {
  ChatCompletionMessageParam,
  ChatCompletionTool,
} from 'openai/resources/chat/completions';

import { runWithToolHooks } from '@/lib/agent/hooks';
import { getGroqClient, getGroqModel } from '@/lib/agent/llm';
import {
  extractAndPersistFacts,
  formatFactsForSystemPrompt,
  loadSessionFacts,
  resolveSessionId,
} from '@/lib/agent/memory';
import { getTool, listTools } from '@/lib/agent/tools';
import {
  AgentLoopError,
  type AgentEventHandler,
  type AgentResponse,
  type ToolCallRecord,
} from '@/lib/agent/types';

/** Hard stop so a runaway model cannot loop tools forever (cost + hung requests). */
export const MAX_AGENT_ITERATIONS = 6;

const RESULT_SUMMARY_MAX = 220;

const BASE_SYSTEM_PROMPT = `You are a careful research assistant with access to a web search tool.

Rules:
- Use search_web when you need current or verifiable facts.
- For multi-hop questions, search step by step: use earlier results to form the next query.
- Do not invent URLs or citations.
- When you have enough evidence, answer clearly in plain language without calling more tools.
- Keep answers concise but complete.
- If the user asks you to remember something, acknowledge it; durable facts are stored after your reply.
- Prefer recalling Known facts from prior turns when the user asks about them.`;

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

function summarizeToolResult(result: unknown): string {
  try {
    const raw = JSON.stringify(result);
    if (raw.length <= RESULT_SUMMARY_MAX) {
      return raw;
    }
    return `${raw.slice(0, RESULT_SUMMARY_MAX - 1)}…`;
  } catch {
    return '[unserializable tool result]';
  }
}

async function executeRegisteredTool(
  name: string,
  rawArgs: string,
): Promise<
  { ok: true; args: unknown; result: unknown } | { ok: false; error: string }
> {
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

export interface RunAgentLoopOptions {
  userMessage: string;
  sessionId?: string;
  onEvent?: AgentEventHandler;
}

/**
 * Think → act → observe loop with session memory + tool hooks.
 */
export async function runAgentLoop(
  options: RunAgentLoopOptions,
): Promise<AgentResponse> {
  const { userMessage, onEvent } = options;

  const emit = async (
    event: Parameters<NonNullable<AgentEventHandler>>[0],
  ): Promise<void> => {
    if (onEvent) {
      await onEvent(event);
    }
  };

  const sessionId = await resolveSessionId(options.sessionId);
  const priorFacts = await loadSessionFacts(sessionId);
  const memoryBlock = formatFactsForSystemPrompt(priorFacts);
  const systemContent = memoryBlock
    ? `${BASE_SYSTEM_PROMPT}\n\n${memoryBlock}`
    : BASE_SYSTEM_PROMPT;

  const client = getGroqClient();
  const tools = toChatTools();
  const toolCalls: ToolCallRecord[] = [];

  const messages: ChatCompletionMessageParam[] = [
    { role: 'system', content: systemContent },
    { role: 'user', content: userMessage },
  ];

  for (let iteration = 1; iteration <= MAX_AGENT_ITERATIONS; iteration += 1) {
    await emit({ type: 'thinking', iteration });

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

      let savedFacts: { key: string; value: string }[] = [];
      try {
        savedFacts = await extractAndPersistFacts({
          sessionId,
          userMessage,
          answer,
        });
      } catch (error) {
        console.error('Fact persistence failed:', error);
      }

      const response: AgentResponse = {
        answer,
        toolCalls,
        iterations: iteration,
        sessionId,
        savedFacts,
      };
      await emit({
        type: 'final_answer',
        answer: response.answer,
        toolCalls: response.toolCalls,
        iterations: response.iterations,
        sessionId,
        savedFacts,
      });
      return response;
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

      let parsedArgs: unknown = call.function.arguments;
      try {
        parsedArgs = call.function.arguments.trim()
          ? JSON.parse(call.function.arguments)
          : {};
      } catch {
        parsedArgs = call.function.arguments;
      }

      await emit({
        type: 'tool_call',
        name: call.function.name,
        args: parsedArgs,
      });

      const { value: execution, log } = await runWithToolHooks({
        sessionId,
        name: call.function.name,
        args: parsedArgs,
        run: () =>
          executeRegisteredTool(call.function.name, call.function.arguments),
        summarize: (result) => {
          if (result.ok) {
            return { summary: summarizeToolResult(result.result) };
          }
          return {
            summary: summarizeToolResult({ error: result.error }),
            error: result.error,
          };
        },
      });

      await emit({
        type: 'tool_log',
        toolName: call.function.name,
        durationMs: log.durationMs,
        timestamp: log.startedAt.toISOString(),
        error: log.error,
      });

      if (execution.ok) {
        toolCalls.push({
          name: call.function.name,
          args: execution.args,
          result: execution.result,
        });
        await emit({
          type: 'tool_result',
          name: call.function.name,
          summary: summarizeToolResult(execution.result),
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
        await emit({
          type: 'tool_result',
          name: call.function.name,
          summary: summarizeToolResult({ error: execution.error }),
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
