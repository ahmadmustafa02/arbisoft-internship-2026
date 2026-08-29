import {
  cosineSimilarity,
  embedText,
  factToEmbedText,
  parseEmbeddingJson,
  type EmbedFn,
} from '@/lib/agent/memory/embeddings';
import { selectRelevantFacts } from '@/lib/agent/memory/selectRelevantFacts';
import { prisma } from '@/lib/prisma';

/** Default number of nearest facts to inject into the system prompt. */
export const VECTOR_TOP_K = 5;

export interface MemoryFactWithEmbedding {
  key: string;
  value: string;
  embedding: number[] | null;
}

export interface RankedFact {
  key: string;
  value: string;
  score: number;
}

export interface RetrieveRelevantFactsOptions {
  sessionId: string;
  userMessage: string;
  k?: number;
  /** Injected for tests — defaults to embedText. */
  embed?: EmbedFn;
  /**
   * When true (default), on embedding failure fall back to the LLM relevance
   * filter (selectRelevantFacts), which itself may fall back to inject-all.
   */
  useLlmFallback?: boolean;
}

/**
 * Rank facts by cosine similarity to a query embedding (highest first).
 * Pure / testable — does not call the network.
 */
export function rankFactsBySimilarity(
  queryEmbedding: number[],
  facts: MemoryFactWithEmbedding[],
): RankedFact[] {
  const ranked: RankedFact[] = [];

  for (const fact of facts) {
    if (!fact.embedding) {
      continue;
    }
    ranked.push({
      key: fact.key,
      value: fact.value,
      score: cosineSimilarity(queryEmbedding, fact.embedding),
    });
  }

  ranked.sort((a, b) => b.score - a.score);
  return ranked;
}

async function loadFactsWithEmbeddings(
  sessionId: string,
): Promise<MemoryFactWithEmbedding[]> {
  const rows = await prisma.fact.findMany({
    where: { sessionId },
    orderBy: { createdAt: 'asc' },
    select: { id: true, key: true, value: true, embedding: true },
  });

  return rows.map((row) => ({
    key: row.key,
    value: row.value,
    embedding: parseEmbeddingJson(row.embedding),
    // id kept only for lazy embed updates below via separate query
  }));
}

/**
 * After cosine ranking: keep strong neighbors only (relative to best score),
 * then cut to top-k. Pure helper for tests and retrieveRelevantFacts.
 */
export function pickTopRelevantFacts(
  ranked: RankedFact[],
  k: number,
): { key: string; value: string }[] {
  if (ranked.length === 0) {
    return [];
  }
  const best = ranked[0]?.score ?? 0;
  const minScore = Math.min(0.2, best);
  const relativeFloor = best > 0 ? best * 0.72 : 0;
  const filtered = ranked.filter(
    (row) => row.score >= minScore && row.score >= relativeFloor,
  );
  const selected = (filtered.length > 0 ? filtered : ranked).slice(
    0,
    Math.max(1, k),
  );
  return selected.map(({ key, value }) => ({ key, value }));
}

/**
 * Embed the user message and return the top-k most similar stored facts.
 * Fallback chain on embed failure: LLM selectRelevantFacts → (its own) inject-all.
 */
export async function retrieveRelevantFacts(
  options: RetrieveRelevantFactsOptions,
): Promise<{ key: string; value: string }[]> {
  const {
    sessionId,
    userMessage,
    k = VECTOR_TOP_K,
    embed = embedText,
    useLlmFallback = true,
  } = options;

  const facts = await loadFactsWithEmbeddings(sessionId);
  if (facts.length === 0) {
    return [];
  }

  // Best-effort: fill missing embeddings so older rows become searchable.
  for (const fact of facts) {
    if (fact.embedding) {
      continue;
    }
    try {
      const vector = await embed(factToEmbedText(fact.key, fact.value));
      fact.embedding = vector;
      await prisma.fact.updateMany({
        where: { sessionId, key: fact.key },
        data: { embedding: vector },
      });
    } catch (error) {
      console.error(
        `Lazy embed failed for fact "${fact.key}":`,
        error,
      );
    }
  }

  const withVectors = facts.filter((f) => f.embedding);
  if (withVectors.length === 0) {
    if (!useLlmFallback) {
      return facts.map(({ key, value }) => ({ key, value }));
    }
    return selectRelevantFacts({
      facts: facts.map(({ key, value }) => ({ key, value })),
      userMessage,
    });
  }

  let queryEmbedding: number[];
  try {
    queryEmbedding = await embed(userMessage);
  } catch (error) {
    console.error(
      'Query embedding failed; falling back to LLM relevance filter:',
      error,
    );
    if (!useLlmFallback) {
      return facts.map(({ key, value }) => ({ key, value }));
    }
    return selectRelevantFacts({
      facts: facts.map(({ key, value }) => ({ key, value })),
      userMessage,
    });
  }

  const ranked = rankFactsBySimilarity(queryEmbedding, withVectors);
  return pickTopRelevantFacts(ranked, k);
}
