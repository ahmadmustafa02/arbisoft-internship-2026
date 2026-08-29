/**
 * @vitest-environment node
 */
import { describe, expect, it, vi } from 'vitest';

import {
  pickTopRelevantFacts,
  rankFactsBySimilarity,
  retrieveRelevantFacts,
} from '@/lib/agent/memory/vectorSearch';

describe('rankFactsBySimilarity', () => {
  it('ranks the nearest fact top-1 among several (not all equally)', () => {
    const query = [1, 0, 0];
    const facts = [
      { key: 'user_name', value: 'Ahmad', embedding: [0, 1, 0] },
      { key: 'favorite_color', value: 'teal', embedding: [0.98, 0.1, 0] },
      { key: 'employer', value: 'Placentek', embedding: [0, 0, 1] },
      { key: 'pet_name', value: 'Mango', embedding: [0.1, 0.9, 0] },
      {
        key: 'research_topic',
        value: 'IoT IDS',
        embedding: [0.05, 0.05, 0.9],
      },
      { key: 'home_city', value: 'Islamabad', embedding: null },
    ];

    const ranked = rankFactsBySimilarity(query, facts);
    expect(ranked.length).toBe(5);
    expect(ranked[0]?.key).toBe('favorite_color');
    expect(ranked[0]?.score ?? 0).toBeGreaterThan(ranked[1]?.score ?? 0);
    expect(ranked.map((r) => r.key)).not.toContain('home_city');
  });
});

describe('pickTopRelevantFacts', () => {
  it('keeps the clear winner and drops weak neighbors (not inject-all)', () => {
    const selected = pickTopRelevantFacts(
      [
        { key: 'favorite_color', value: 'teal', score: 0.88 },
        { key: 'pet_name', value: 'Mango', score: 0.21 },
        { key: 'employer', value: 'Placentek', score: 0.15 },
      ],
      5,
    );
    expect(selected).toEqual([{ key: 'favorite_color', value: 'teal' }]);
  });
});

describe('retrieveRelevantFacts empty session', () => {
  it('returns [] without calling embed when session has no facts', async () => {
    const embed = vi.fn(async () => [1, 0, 0]);
    const result = await retrieveRelevantFacts({
      sessionId: 'nonexistent-session-for-empty',
      userMessage: 'What color do I like?',
      embed,
      useLlmFallback: false,
    });
    expect(result).toEqual([]);
    expect(embed).not.toHaveBeenCalled();
  });
});
