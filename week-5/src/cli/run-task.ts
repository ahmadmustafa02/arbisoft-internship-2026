/**
 * CLI: npx tsx src/cli/run-task.ts "your task here"
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { config } from 'dotenv';

import { runSupervisor } from '../supervisor/runSupervisor.js';

const week5Root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
);
config({ path: path.join(week5Root, '.env'), quiet: true, override: true });

async function main(): Promise<void> {
  const task = process.argv.slice(2).join(' ').trim();
  if (!task) {
    console.error('Usage: npx tsx src/cli/run-task.ts "<task>"');
    process.exitCode = 1;
    return;
  }

  const result = await runSupervisor(task);
  console.log('\n=== PLAN ===');
  console.log(JSON.stringify(result.plan, null, 2));
  console.log('\n=== WORKER RESULTS ===');
  console.log(JSON.stringify(result.workerResults, null, 2));
  console.log('\n=== ANSWER ===');
  console.log(result.answer);
  if (result.trace) {
    console.log('\n=== TRACE ===');
    console.log(`runId=${result.trace.runId}`);
    console.log(`file=${result.trace.path ?? '(in-memory only)'}`);
    console.log(JSON.stringify(result.trace.events, null, 2));
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
