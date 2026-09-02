import OpenAI from 'openai';

const GROQ_BASE_URL = 'https://api.groq.com/openai/v1';
export const DEFAULT_GROQ_MODEL = 'llama-3.3-70b-versatile';

let cachedClient: OpenAI | null = null;

export function getGroqModel(): string {
  const fromEnv = process.env.GROQ_MODEL?.trim();
  return fromEnv && fromEnv.length > 0 ? fromEnv : DEFAULT_GROQ_MODEL;
}

export function assertGroqConfigured(): string {
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key) {
    throw new Error('GROQ_API_KEY is missing. Add it to week-5/.env');
  }
  return key;
}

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

export async function groqJsonCompletion(options: {
  system: string;
  user: string;
  temperature?: number;
}): Promise<string> {
  const client = getGroqClient();
  let completion;
  try {
    completion = await client.chat.completions.create({
      model: getGroqModel(),
      temperature: options.temperature ?? 0,
      messages: [
        { role: 'system', content: options.system },
        { role: 'user', content: options.user },
      ],
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Groq request failed';
    throw new Error(`Groq chat completion failed: ${message}`);
  }

  const raw = completion.choices[0]?.message?.content?.trim() ?? '';
  if (!raw) {
    throw new Error('Groq returned an empty completion');
  }
  return raw
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
}
