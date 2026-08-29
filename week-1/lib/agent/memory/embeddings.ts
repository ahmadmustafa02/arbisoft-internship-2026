import OpenAI from 'openai';

export const DEFAULT_OPENAI_EMBEDDING_MODEL = 'text-embedding-3-small';

export type EmbedFn = (text: string) => Promise<number[]>;

/**
 * Text we embed for a stored fact (key + value so queries can match either side).
 */
export function factToEmbedText(key: string, value: string): string {
  return `${key}: ${value}`;
}

/**
 * Cosine similarity in [-1, 1]: how aligned two vectors are in direction.
 * Identical direction → ~1; opposite → ~-1; orthogonal → ~0.
 * Plainly: sum of pairwise products (dot) divided by both lengths.
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) {
    return 0;
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    dot += x * y;
    normA += x * x;
    normB += y * y;
  }

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export function parseEmbeddingJson(value: unknown): number[] | null {
  if (!Array.isArray(value)) {
    return null;
  }
  if (!value.every((n) => typeof n === 'number' && Number.isFinite(n))) {
    return null;
  }
  return value.length > 0 ? (value as number[]) : null;
}

function getOpenAiEmbeddingModel(): string {
  const fromEnv = process.env.OPENAI_EMBEDDING_MODEL?.trim();
  return fromEnv && fromEnv.length > 0
    ? fromEnv
    : DEFAULT_OPENAI_EMBEDDING_MODEL;
}

async function embedWithOpenAI(text: string): Promise<number[]> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('OPENAI_API_KEY is missing.');
  }

  const client = new OpenAI({ apiKey });
  const response = await client.embeddings.create({
    model: getOpenAiEmbeddingModel(),
    input: text,
  });

  const vector = response.data[0]?.embedding;
  if (!vector || vector.length === 0) {
    throw new Error('OpenAI embeddings returned an empty vector.');
  }
  return vector;
}

let miniLmExtractor: ((text: string) => Promise<number[]>) | null = null;

async function embedWithMiniLm(text: string): Promise<number[]> {
  if (!miniLmExtractor) {
    const { pipeline } = await import('@xenova/transformers');
    const extractor = await pipeline(
      'feature-extraction',
      'Xenova/all-MiniLM-L6-v2',
    );
    miniLmExtractor = async (input: string) => {
      const output = await extractor(input, {
        pooling: 'mean',
        normalize: true,
      });
      return Array.from(output.data as Float32Array);
    };
  }
  return miniLmExtractor(text);
}

/**
 * Generate an embedding for text.
 * Primary: OpenAI text-embedding-3-small (Groq has no embed models on this account).
 * Fallback: local MiniLM via @xenova/transformers.
 */
export async function embedText(text: string): Promise<number[]> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('Cannot embed empty text.');
  }

  try {
    return await embedWithOpenAI(trimmed);
  } catch (openAiError) {
    console.error(
      'OpenAI embedding failed; trying local MiniLM fallback:',
      openAiError,
    );
    try {
      return await embedWithMiniLm(trimmed);
    } catch (miniLmError) {
      console.error('Local MiniLM embedding failed:', miniLmError);
      throw openAiError instanceof Error
        ? openAiError
        : new Error('Embedding generation failed.');
    }
  }
}
