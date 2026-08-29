/**
 * Live demo: seed 6 facts with OpenAI embeddings, retrieve by cosine for a
 * color question, then force embed failure to exercise LLM fallback.
 */
import { config } from 'dotenv';

config({ quiet: true, override: true });

import { embedText, factToEmbedText } from '../lib/agent/memory/embeddings';
import { resolveSessionId } from '../lib/agent/memory';
import { retrieveRelevantFacts } from '../lib/agent/memory/vectorSearch';
import { prisma } from '../lib/prisma';

async function main(): Promise<void> {
  const sessionId = await resolveSessionId(undefined);
  await prisma.fact.deleteMany({ where: { sessionId } });

  const facts = [
    { key: 'user_name', value: 'Ahmad Mustafa' },
    { key: 'favorite_color', value: 'teal' },
    { key: 'research_topic', value: 'IoT intrusion detection' },
    { key: 'pet_name', value: 'Mango' },
    { key: 'home_city', value: 'Islamabad' },
    { key: 'employer', value: 'Placentek' },
  ];

  console.log('Seeding', facts.length, 'facts with embeddings…');
  for (const fact of facts) {
    const embedding = await embedText(factToEmbedText(fact.key, fact.value));
    await prisma.fact.create({
      data: {
        sessionId,
        key: fact.key,
        value: fact.value,
        embedding,
      },
    });
    console.log('  embedded', fact.key, 'dims=', embedding.length);
  }

  const question = 'What color do I like?';
  console.log('\nQuery:', question);
  const retrieved = await retrieveRelevantFacts({
    sessionId,
    userMessage: question,
  });
  console.log(
    'Retrieved',
    retrieved.length,
    'fact(s):',
    retrieved.map((f) => `${f.key}=${f.value}`).join('; '),
  );

  if (retrieved.length === 0) {
    throw new Error('Expected at least favorite_color');
  }
  if (!retrieved.some((f) => f.key === 'favorite_color')) {
    throw new Error(`Expected favorite_color in results: ${JSON.stringify(retrieved)}`);
  }
  if (retrieved.length >= facts.length) {
    throw new Error('Expected fewer than all facts (vector filter failed)');
  }
  console.log('PASS: vector retrieval returned a subset including favorite_color');

  console.log('\nForcing query embed failure…');
  const fallback = await retrieveRelevantFacts({
    sessionId,
    userMessage: question,
    embed: async () => {
      throw new Error('forced embed failure for fallback demo');
    },
    useLlmFallback: true,
  });
  console.log(
    'Fallback returned',
    fallback.length,
    'fact(s):',
    fallback.map((f) => f.key).join(', '),
  );
  if (fallback.length === 0) {
    throw new Error('Fallback should still return something (LLM or all)');
  }
  console.log('PASS: embed failure did not break retrieval (fallback chain)');
  console.log('sessionId=', sessionId);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
