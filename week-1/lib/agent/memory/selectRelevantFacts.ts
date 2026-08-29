import { z } from 'zod';

import { getGroqClient, getGroqModel } from '@/lib/agent/llm';

/**
 * LLM-based relevance filter (Week 4 interim approach).
 * Kept as a documented fallback when embedding/vector retrieval fails —
 * see retrieveRelevantFacts in vectorSearch.ts. Prefer vector search in the loop.
 */

/** Local shape so this module does not import the memory barrel (avoids cycles). */
export interface SelectableFact {
  key: string;
  value: string;
}

/** Below this count, inject every fact — an LLM round-trip isn't worth it. */
export const FACT_RELEVANCE_THRESHOLD = 5;

const selectedKeysSchema = z.object({
  keys: z.array(z.string().trim().min(1).max(80)).max(20),
});

export type RelevanceFallback = 'all' | 'none';

export interface SelectRelevantFactsOptions {
  facts: SelectableFact[];
  userMessage: string;
  /** Defaults to FACT_RELEVANCE_THRESHOLD (5). */
  threshold?: number;
  /**
   * When the LLM pick fails (network, bad JSON, empty selection of unknown keys),
   * inject all facts or none. Default: all (preserve recall over prompt size).
   */
  onErrorFallback?: RelevanceFallback;
  /**
   * Injected for unit tests. Production path uses a short Groq JSON call.
   * Should return fact keys to keep (subset of facts[].key).
   */
  selectKeys?: (input: {
    facts: SelectableFact[];
    userMessage: string;
  }) => Promise<string[]>;
}

export function filterFactsByKeys(
  facts: SelectableFact[],
  keys: string[],
): SelectableFact[] {
  const wanted = new Set(
    keys.map((key) => key.trim().toLowerCase()).filter(Boolean),
  );
  if (wanted.size === 0) {
    return [];
  }
  return facts.filter((fact) => wanted.has(fact.key.toLowerCase()));
}

async function defaultSelectKeys(input: {
  facts: SelectableFact[];
  userMessage: string;
}): Promise<string[]> {
  const client = getGroqClient();
  const completion = await client.chat.completions.create({
    model: getGroqModel(),
    temperature: 0,
    messages: [
      {
        role: 'system',
        content: `You select which stored memory facts are relevant to the user's latest message.
Return JSON only: {"keys":["snake_case_key",...]}
Rules:
- Only use keys from the provided fact list.
- Prefer the smallest useful subset (often 1-3 keys).
- If none are relevant, return {"keys":[]}.
- Do not invent keys.`,
      },
      {
        role: 'user',
        content: JSON.stringify({
          userMessage: input.userMessage,
          facts: input.facts,
        }),
      },
    ],
  });

  const raw = completion.choices[0]?.message?.content?.trim() ?? '';
  const jsonText = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const parsedJson: unknown = JSON.parse(jsonText);
  const validated = selectedKeysSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new Error(`Invalid relevance JSON: ${validated.error.message}`);
  }

  return validated.data.keys;
}

/**
 * Pick session facts to inject into the system prompt.
 * ≤ threshold → all facts (no LLM). Above → LLM key selection, with fallback on errors.
 */
export async function selectRelevantFacts(
  options: SelectRelevantFactsOptions,
): Promise<SelectableFact[]> {
  const {
    facts,
    userMessage,
    threshold = FACT_RELEVANCE_THRESHOLD,
    onErrorFallback = 'all',
    selectKeys = defaultSelectKeys,
  } = options;

  if (facts.length === 0) {
    return [];
  }

  if (facts.length <= threshold) {
    return facts;
  }

  const fallback = (): SelectableFact[] =>
    onErrorFallback === 'none' ? [] : facts;

  try {
    const keys = await selectKeys({ facts, userMessage });
    const selected = filterFactsByKeys(facts, keys);
    // Model returned only unknown keys — treat as selection failure.
    if (keys.length > 0 && selected.length === 0) {
      console.error(
        'Fact relevance selection returned unknown keys:',
        keys.slice(0, 10),
      );
      return fallback();
    }
    return selected;
  } catch (error) {
    console.error('Fact relevance selection failed:', error);
    return fallback();
  }
}
