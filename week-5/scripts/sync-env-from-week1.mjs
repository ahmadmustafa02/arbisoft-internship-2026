import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const w1 = readFileSync(resolve('../week-1/.env'), 'utf8');
const map = Object.fromEntries(
  w1
    .split(/\r?\n/)
    .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
    .map((l) => {
      const i = l.indexOf('=');
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
);

const lines = [
  'DATABASE_URL="file:../week-1/prisma/dev.db"',
  `GROQ_API_KEY=${map.GROQ_API_KEY ?? ''}`,
  `GROQ_MODEL=${map.GROQ_MODEL ?? ''}`,
  `TAVILY_API_KEY=${map.TAVILY_API_KEY ?? ''}`,
];

writeFileSync('.env', `${lines.join('\n')}\n`);
console.log(
  'wrote week-5 .env keys:',
  lines.map((l) => l.split('=')[0]).join(', '),
);
