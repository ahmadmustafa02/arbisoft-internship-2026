/**
 * @vitest-environment node
 */
import { describe, expect, it, vi } from 'vitest';

import {
  FACT_RELEVANCE_THRESHOLD,
  filterFactsByKeys,
  selectRelevantFacts,
} from '@/lib/agent/memory/selectRelevantFacts';

const manyFacts = [
  { key: 'user_name', value: 'Ahmad' },
  { key: 'favorite_color', value: 'teal' },
  { key: 'research_topic', value: 'RAG evaluation' },
  { key: 'pet_name', value: 'Mango' },
  { key: 'home_city', value: 'Islamabad' },
  { key: 'preferred_stack', value: 'Next.js + Prisma' },
];

describe('filterFactsByKeys', () => {
  it('matches keys case-insensitively and drops unknowns', () => {
    const selected = filterFactsByKeys(manyFacts, [
      'USER_NAME',
      'missing',
      'pet_name',
    ]);
    expect(selected).toEqual([
      { key: 'user_name', value: 'Ahmad' },
      { key: 'pet_name', value: 'Mango' },
    ]);
  });
});

describe('selectRelevantFacts', () => {
  it('returns all facts when at or below the threshold (no LLM)', async () => {
    const selectKeys = vi.fn(async () => ['user_name']);
    const facts = manyFacts.slice(0, FACT_RELEVANCE_THRESHOLD);
    const selected = await selectRelevantFacts({
      facts,
      userMessage: 'What is my name?',
      selectKeys,
    });
    expect(selected).toEqual(facts);
    expect(selectKeys).not.toHaveBeenCalled();
  });

  it('uses LLM selection when above the threshold', async () => {
    const selectKeys = vi.fn(async () => ['research_topic']);
    const selected = await selectRelevantFacts({
      facts: manyFacts,
      userMessage: 'Remind me what I am researching',
      selectKeys,
    });
    expect(selectKeys).toHaveBeenCalledOnce();
    expect(selected).toEqual([
      { key: 'research_topic', value: 'RAG evaluation' },
    ]);
  });

  it('falls back to all facts when selection throws', async () => {
    const selected = await selectRelevantFacts({
      facts: manyFacts,
      userMessage: 'anything',
      selectKeys: async () => {
        throw new Error('network down');
      },
    });
    expect(selected).toEqual(manyFacts);
  });

  it('can fall back to none when configured', async () => {
    const selected = await selectRelevantFacts({
      facts: manyFacts,
      userMessage: 'anything',
      onErrorFallback: 'none',
      selectKeys: async () => {
        throw new Error('bad json');
      },
    });
    expect(selected).toEqual([]);
  });

  it('falls back when the model invents unknown keys', async () => {
    const selected = await selectRelevantFacts({
      facts: manyFacts,
      userMessage: 'anything',
      selectKeys: async () => ['not_a_real_key'],
    });
    expect(selected).toEqual(manyFacts);
  });

  it('allows an empty relevant set when the model returns no keys', async () => {
    const selected = await selectRelevantFacts({
      facts: manyFacts,
      userMessage: 'What is 2+2?',
      selectKeys: async () => [],
    });
    expect(selected).toEqual([]);
  });
});
