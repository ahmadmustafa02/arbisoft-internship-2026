import type { z } from 'zod';

/** JSON Schema object passed to the LLM for function/tool calling. */
export type JsonSchemaObject = {
  type: 'object';
  properties: Record<string, unknown>;
  required?: string[];
  additionalProperties?: boolean;
};

/**
 * A callable agent skill. `parameters` is the JSON schema for the LLM;
 * `inputSchema` validates args before `execute` runs.
 */
export interface Tool<TArgs = unknown> {
  name: string;
  description: string;
  parameters: JsonSchemaObject;
  inputSchema: z.ZodType<TArgs>;
  execute: (args: TArgs) => Promise<unknown>;
}

export interface ToolCallRecord {
  name: string;
  args: unknown;
  result: unknown;
}

export interface AgentMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  toolCallId?: string;
  name?: string;
}

export interface AgentResponse {
  answer: string;
  toolCalls: ToolCallRecord[];
  iterations: number;
  sessionId: string;
  savedFacts?: { key: string; value: string }[];
}

/** NDJSON stream events from POST /api/agent */
export type AgentStreamEvent =
  | { type: 'thinking'; iteration: number }
  | { type: 'tool_call'; name: string; args: unknown }
  | { type: 'tool_result'; name: string; summary: string }
  | {
      type: 'tool_log';
      toolName: string;
      durationMs: number;
      timestamp: string;
      error?: string;
    }
  | {
      type: 'final_answer';
      answer: string;
      toolCalls: ToolCallRecord[];
      iterations: number;
      sessionId: string;
      savedFacts?: { key: string; value: string }[];
    }
  | { type: 'error'; message: string };

export type AgentEventHandler = (
  event: AgentStreamEvent,
) => void | Promise<void>;

export class AgentConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AgentConfigError';
  }
}

export class AgentLoopError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AgentLoopError';
  }
}
