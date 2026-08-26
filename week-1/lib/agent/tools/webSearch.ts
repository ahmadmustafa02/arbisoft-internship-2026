import { z } from 'zod';

import { AgentConfigError, type Tool } from '@/lib/agent/types';

const TAVILY_ENDPOINT = 'https://api.tavily.com/search';
const MAX_RESULTS = 5;
const MAX_CONTENT_CHARS = 400;

const searchWebArgsSchema = z.object({
  query: z
    .string()
    .trim()
    .min(1, 'query must not be empty')
    .max(300, 'query must be at most 300 characters'),
});

export type SearchWebArgs = z.infer<typeof searchWebArgsSchema>;

export interface WebSearchHit {
  title: string;
  url: string;
  content: string;
}

export interface WebSearchResult {
  query: string;
  results: WebSearchHit[];
}

interface TavilyResponse {
  results?: Array<{
    title?: string;
    url?: string;
    content?: string;
  }>;
}

function requireTavilyApiKey(): string {
  const key = process.env.TAVILY_API_KEY?.trim();
  if (!key) {
    throw new AgentConfigError(
      'TAVILY_API_KEY is missing. Add it to your .env file.',
    );
  }
  return key;
}

function truncate(text: string, max: number): string {
  if (text.length <= max) {
    return text;
  }
  return `${text.slice(0, max - 1)}…`;
}

/**
 * Calls Tavily Search and returns a bounded, LLM-friendly payload.
 * Tavily is agent-oriented JSON with a usable free tier (vs raw SERP HTML).
 */
async function executeSearchWeb(args: SearchWebArgs): Promise<WebSearchResult> {
  const apiKey = requireTavilyApiKey();

  let response: Response;
  try {
    response = await fetch(TAVILY_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        query: args.query,
        max_results: MAX_RESULTS,
        search_depth: 'basic',
        include_answer: false,
      }),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown network error';
    throw new Error(`Web search request failed: ${message}`);
  }

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(
      `Web search API error (${response.status}): ${truncate(body, 200) || response.statusText}`,
    );
  }

  let data: TavilyResponse;
  try {
    data = (await response.json()) as TavilyResponse;
  } catch {
    throw new Error('Web search API returned invalid JSON.');
  }

  const results: WebSearchHit[] = (data.results ?? [])
    .slice(0, MAX_RESULTS)
    .map((hit) => ({
      title: truncate(hit.title?.trim() || 'Untitled', 120),
      url: hit.url?.trim() || '',
      content: truncate(hit.content?.trim() || '', MAX_CONTENT_CHARS),
    }))
    .filter((hit) => hit.url.length > 0);

  return {
    query: args.query,
    results,
  };
}

export const webSearchTool: Tool<SearchWebArgs> = {
  name: 'search_web',
  description:
    'Search the live web for current information. Use for facts, people, companies, dates, and news. Pass a focused query string.',
  parameters: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: 'Focused search query (keywords or a short question).',
      },
    },
    required: ['query'],
    additionalProperties: false,
  },
  inputSchema: searchWebArgsSchema,
  execute: executeSearchWeb,
};
