import { z } from 'zod';

import { getGroqClient, getGroqModel } from '@/lib/agent/llm';
import {
  embedText,
  factToEmbedText,
} from '@/lib/agent/memory/embeddings';
import { prisma } from '@/lib/prisma';

export {
  FACT_RELEVANCE_THRESHOLD,
  filterFactsByKeys,
  selectRelevantFacts,
} from '@/lib/agent/memory/selectRelevantFacts';
export type {
  RelevanceFallback,
  SelectRelevantFactsOptions,
} from '@/lib/agent/memory/selectRelevantFacts';
export {
  cosineSimilarity,
  embedText,
  factToEmbedText,
} from '@/lib/agent/memory/embeddings';
export {
  rankFactsBySimilarity,
  retrieveRelevantFacts,
  VECTOR_TOP_K,
} from '@/lib/agent/memory/vectorSearch';

export interface MemoryFact {
  key: string;
  value: string;
}

const extractedFactsSchema = z.object({
  facts: z
    .array(
      z.object({
        key: z
          .string()
          .trim()
          .min(1)
          .max(80)
          .transform((key) =>
            key
              .toLowerCase()
              .replace(/[^a-z0-9_]+/g, '_')
              .replace(/^_+|_+$/g, '')
              .slice(0, 80),
          ),
        value: z.string().trim().min(1).max(500),
      }),
    )
    .max(5),
});

/**
 * Ensures a Session row exists. Creates one when sessionId is missing/unknown.
 */
export async function resolveSessionId(
  sessionId: string | undefined,
): Promise<string> {
  if (sessionId) {
    const existing = await prisma.session.findUnique({
      where: { id: sessionId },
      select: { id: true },
    });
    if (existing) {
      return existing.id;
    }
  }

  const created = await prisma.session.create({ data: {} });
  return created.id;
}

export async function loadSessionFacts(
  sessionId: string,
): Promise<MemoryFact[]> {
  const rows = await prisma.fact.findMany({
    where: { sessionId },
    orderBy: { createdAt: 'asc' },
    select: { key: true, value: true },
  });
  return rows;
}

export function formatFactsForSystemPrompt(facts: MemoryFact[]): string {
  if (facts.length === 0) {
    return '';
  }

  const lines = facts.map((fact) => `- ${fact.key}: ${fact.value}`).join('\n');
  return [
    'Known facts from prior turns in this session (use when relevant; do not invent extras):',
    lines,
  ].join('\n');
}

/**
 * Best-effort extraction of durable facts after a turn.
 * Failures are logged and ignored so the user still gets their answer.
 */
export async function extractAndPersistFacts(options: {
  sessionId: string;
  userMessage: string;
  answer: string;
}): Promise<MemoryFact[]> {
  const client = getGroqClient();

  let completion;
  try {
    completion = await client.chat.completions.create({
      model: getGroqModel(),
      temperature: 0,
      messages: [
        {
          role: 'system',
          content: `Extract 0-5 durable key/value facts worth remembering across later conversations.
Prefer stable preferences and research topics (e.g. research_topic, user_name).
Skip ephemeral search trivia, URLs, and one-off Q&A fluff.
Return JSON only: {"facts":[{"key":"snake_case","value":"..."}]}
If nothing durable, return {"facts":[]}.`,
        },
        {
          role: 'user',
          content: JSON.stringify({
            userMessage: options.userMessage,
            assistantAnswer: options.answer,
          }),
        },
      ],
    });
  } catch (error) {
    console.error('Fact extraction LLM call failed:', error);
    return [];
  }

  const raw = completion.choices[0]?.message?.content?.trim() ?? '';
  const jsonText = raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(jsonText);
  } catch {
    console.error('Fact extraction returned non-JSON:', raw.slice(0, 200));
    return [];
  }

  const validated = extractedFactsSchema.safeParse(parsedJson);
  if (!validated.success) {
    console.error('Fact extraction failed validation:', validated.error.message);
    return [];
  }

  const persisted: MemoryFact[] = [];

  for (const fact of validated.data.facts) {
    if (!fact.key) {
      continue;
    }

    await prisma.fact.upsert({
      where: {
        sessionId_key: {
          sessionId: options.sessionId,
          key: fact.key,
        },
      },
      create: {
        sessionId: options.sessionId,
        key: fact.key,
        value: fact.value,
      },
      update: {
        value: fact.value,
      },
    });

    try {
      const embedding = await embedText(factToEmbedText(fact.key, fact.value));
      await prisma.fact.update({
        where: {
          sessionId_key: {
            sessionId: options.sessionId,
            key: fact.key,
          },
        },
        data: { embedding },
      });
    } catch (error) {
      console.error(
        `Failed to embed fact "${fact.key}" (stored without vector):`,
        error,
      );
    }

    persisted.push({ key: fact.key, value: fact.value });
  }

  return persisted;
}
