import OpenAI from 'openai';

import { AgentConfigError } from '@/lib/agent/types';

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';

/** Prompt default; override with GROQ_MODEL if your Groq account lacks that id. */
export const DEFAULT_GROQ_MODEL = 'llama-3.3-70b-versatile';

let cachedClient: OpenAI | null = null;
let resolvedApiKey: string | null = null;

export function getGroqModel(): string {
  const fromEnv = process.env.GROQ_MODEL?.trim();
  return fromEnv && fromEnv.length > 0 ? fromEnv : DEFAULT_GROQ_MODEL;
}

/**
 * Validates GROQ_API_KEY immediately (call from API route / agent entry)
 * so misconfiguration fails before any tool/LLM work.
 */
export function assertGroqConfigured(): string {
  if (resolvedApiKey) {
    return resolvedApiKey;
  }

  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) {
    throw new AgentConfigError(
      'GROQ_API_KEY is missing. Add it to your .env file.',
    );
  }

  resolvedApiKey = key;
  return key;
}

/**
 * Groq OpenAI-compatible client (lazy singleton after assertGroqConfigured).
 */
export function getGroqClient(): OpenAI {
  const apiKey = assertGroqConfigured();

  if (!cachedClient) {
    cachedClient = new OpenAI({
      apiKey,
      baseURL: GROQ_BASE_URL,
    });
  }

  return cachedClient;
}
