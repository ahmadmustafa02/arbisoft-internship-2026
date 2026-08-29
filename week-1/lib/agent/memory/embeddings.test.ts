/**
 * @vitest-environment node
 */
import { describe, expect, it } from 'vitest';

import {
  cosineSimilarity,
  factToEmbedText,
  parseEmbeddingJson,
} from '@/lib/agent/memory/embeddings';

describe('cosineSimilarity', () => {
  it('returns ~1 for identical vectors', () => {
    expect(cosineSimilarity([1, 0, 0], [1, 0, 0])).toBeCloseTo(1);
    expect(cosineSimilarity([0.5, 0.5], [0.5, 0.5])).toBeCloseTo(1);
  });

  it('returns ~0 for orthogonal vectors', () => {
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0);
  });

  it('returns ~-1 for opposite vectors', () => {
    expect(cosineSimilarity([1, 0], [-1, 0])).toBeCloseTo(-1);
  });

  it('returns 0 for empty or mismatched lengths', () => {
    expect(cosineSimilarity([], [1])).toBe(0);
    expect(cosineSimilarity([1, 2], [1])).toBe(0);
  });
});

describe('factToEmbedText / parseEmbeddingJson', () => {
  it('formats key and value for embedding', () => {
    expect(factToEmbedText('favorite_color', 'teal')).toBe(
      'favorite_color: teal',
    );
  });

  it('parses valid embedding JSON arrays only', () => {
    expect(parseEmbeddingJson([0.1, 0.2])).toEqual([0.1, 0.2]);
    expect(parseEmbeddingJson('nope')).toBeNull();
    expect(parseEmbeddingJson([1, 'x'])).toBeNull();
    expect(parseEmbeddingJson([])).toBeNull();
  });
});
