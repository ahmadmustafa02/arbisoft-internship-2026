import { z } from 'zod';

import { tracedToolCall } from '../tracing/trace.js';

const TAVILY_ENDPOINT = 'https://api.tavily.com/search';
const MAX_RESULTS = 5;
const MAX_CONTENT_CHARS = 400;

export const searchQuerySchema = z
  .string()
  .trim()
  .min(1, 'search query is required')
  .max(300);

export type SearchHit = {
  title: string;
  url: string;
  content: string;
};

export type SearchWorkerResult = {
  worker: 'search_worker';
  query: string;
  results: SearchHit[];
};

function requireTavilyApiKey(): string {
  const key = process.env.TAVILY_API_KEY?.trim();
  if (!key) {
    throw new Error('TAVILY_API_KEY is missing. Add it to week-5/.env');
  }
  return key;
}

function truncate(text: string, max: number): string {
  if (text.length <= max) {
    return text;
  }
  return `${text.slice(0, max - 1)}…`;
}

async function tavilySearch(query: string): Promise<SearchHit[]> {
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
        query,
        max_results: MAX_RESULTS,
        search_depth: 'basic',
        include_answer: false,
      }),
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown network error';
    throw new Error(`search_worker request failed: ${message}`);
  }

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(
      `search_worker API error (${response.status}): ${truncate(body, 200) || response.statusText}`,
    );
  }

  let data: {
    results?: Array<{ title?: string; url?: string; content?: string }>;
  };
  try {
    data = (await response.json()) as typeof data;
  } catch {
    throw new Error('search_worker returned invalid JSON');
  }

  return (data.results ?? [])
    .slice(0, MAX_RESULTS)
    .map((hit) => ({
      title: truncate(hit.title?.trim() || 'Untitled', 120),
      url: hit.url?.trim() || '',
      content: truncate(hit.content?.trim() || '', MAX_CONTENT_CHARS),
    }))
    .filter((hit) => hit.url.length > 0);
}

/**
 * search_worker — live web search via Tavily (same approach as Week 4).
 */
export async function runSearchWorker(
  rawQuery: string,
): Promise<SearchWorkerResult> {
  const query = searchQuerySchema.parse(rawQuery);

  const results = await tracedToolCall({
    agent: 'search_worker',
    tool: 'tavily_search',
    args: { query },
    execute: () => tavilySearch(query),
    summarizeResult: (hits) => `${hits.length} hits`,
  });

  return { worker: 'search_worker', query, results };
}
