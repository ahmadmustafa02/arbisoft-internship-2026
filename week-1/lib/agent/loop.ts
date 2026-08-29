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
  retrieveRelevantFacts,
} from '@/lib/agent/memory';
import { getTool, listTools } from '@/lib/agent/tools';
import { listUploadsForSession } from '@/lib/agent/uploads';
import {
  AgentLoopError,
  type AgentEventHandler,
  type AgentResponse,
  type ToolCallRecord,
} from '@/lib/agent/types';

/** Hard stop so a runaway model cannot loop tools forever (cost + hung requests). */
export const MAX_AGENT_ITERATIONS = 6;

const RESULT_SUMMARY_MAX = 220;

const BASE_SYSTEM_PROMPT = `You are a careful research assistant with access to tools:
- search_web: look up current or verifiable facts on the web
- read_file: read a user-uploaded .txt or .pdf by its reference id (file_…)

Rules:
- Use search_web when you need current or verifiable web facts.
- Use read_file when the user asks about an uploaded document; pass the exact reference id.
- If uploaded files are listed below and the question is about the user's education, jobs, resume, or anything in those documents: you MUST call read_file first. Never ask the user to re-upload a file that is already listed.
- For multi-hop questions, search/read step by step.
- Do not invent URLs, citations, or file contents.
- When you have enough evidence, answer clearly without more tool calls.
- Keep answers concise but complete.
- If the user asks you to remember something, acknowledge it; durable facts are stored after your reply.
- Prefer recalling Known facts from prior turns when the user asks about them.`;

function formatUploadedFilesForPrompt(
  files: { reference: string; fileName: string }[],
): string {
  if (files.length === 0) {
    return '';
  }
  const lines = files
    .map((file) => `- ${file.fileName} → reference: ${file.reference}`)
    .join('\n');
  return [
    'User-uploaded files available this turn (call read_file with the reference):',
    lines,
    'Required: if the question depends on these files, call read_file before answering.',
  ].join('\n');
}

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
  uploadedFiles?: { reference: string; fileName: string }[];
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
  // Vector similarity (embeddings + cosine top-k). selectRelevantFacts remains
  // as an internal fallback when embedding fails — see vectorSearch.ts.
  const priorFacts = await loadSessionFacts(sessionId);
  const relevantFacts = await retrieveRelevantFacts({
    sessionId,
    userMessage,
  });
  if (priorFacts.length > relevantFacts.length) {
    console.info(
      `[memory] vector retrieved ${relevantFacts.length}/${priorFacts.length} facts`,
    );
  }
  const memoryBlock = formatFactsForSystemPrompt(relevantFacts);

  const fromClient = options.uploadedFiles ?? [];
  const fromDisk = await listUploadsForSession(sessionId);
  const mergedUploads = new Map<string, { reference: string; fileName: string }>();
  for (const file of [...fromDisk, ...fromClient]) {
    mergedUploads.set(file.reference, file);
  }
  const uploadsBlock = formatUploadedFilesForPrompt([
    ...mergedUploads.values(),
  ]);
  const systemContent = [BASE_SYSTEM_PROMPT, memoryBlock, uploadsBlock]
    .filter((block) => block.length > 0)
    .join('\n\n');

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
