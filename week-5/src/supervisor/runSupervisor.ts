import { groqJsonCompletion } from '../llm/groq.js';
import { runApplicationsWorker } from '../workers/applicationsWorker.js';
import { runSearchWorker } from '../workers/searchWorker.js';
import {
  supervisorPlanSchema,
  type SupervisorPlan,
  type SupervisorRunResult,
} from './types.js';

const PLAN_SYSTEM = `You are a supervisor agent that routes tasks to specialist workers.
Available workers:
- search_worker: live web search (needs searchQuery)
- applications_worker: reads job applications via MCP (set listApplications=true and/or applicationId)

Return JSON only:
{
  "rationale": "short why",
  "workers": ["search_worker" and/or "applications_worker"],
  "searchQuery": "optional string",
  "listApplications": optional boolean,
  "applicationId": "optional cuid"
}

Rules:
- Pick ONLY the workers needed for the user task.
- If the task is only about stored applications, use applications_worker alone.
- If the task needs current web info AND application data, use BOTH workers.
- Never invent application rows, URLs, or search results — workers provide evidence.
- If an application id is mentioned in the task, put it in applicationId.`;

const ANSWER_SYSTEM = `You are a supervisor synthesizing worker results into a final answer.
Use only the provided worker JSON — do not invent applications, companies, or URLs.
Be concise and clear. If evidence is missing, say what is missing.`;

async function planTask(task: string): Promise<SupervisorPlan> {
  const raw = await groqJsonCompletion({
    system: PLAN_SYSTEM,
    user: JSON.stringify({ task }),
  });

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Supervisor plan was not valid JSON: ${raw.slice(0, 200)}`);
  }

  const validated = supervisorPlanSchema.safeParse(parsed);
  if (!validated.success) {
    throw new Error(
      `Supervisor plan failed validation: ${validated.error.message}`,
    );
  }
  return validated.data;
}

async function executePlan(plan: SupervisorPlan): Promise<unknown[]> {
  const jobs: Array<Promise<unknown>> = [];

  if (plan.workers.includes('search_worker') && plan.searchQuery) {
    jobs.push(runSearchWorker(plan.searchQuery));
  }

  if (plan.workers.includes('applications_worker')) {
    jobs.push(
      runApplicationsWorker({
        list: plan.listApplications === true,
        applicationId: plan.applicationId,
      }),
    );
  }

  return Promise.all(jobs);
}

async function synthesizeAnswer(
  task: string,
  plan: SupervisorPlan,
  workerResults: unknown[],
): Promise<string> {
  const raw = await groqJsonCompletion({
    system: ANSWER_SYSTEM,
    user: JSON.stringify({ task, plan, workerResults }),
    temperature: 0.2,
  });

  // Model may return plain text or {"answer":"..."}; accept both.
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'answer' in parsed &&
      typeof (parsed as { answer: unknown }).answer === 'string'
    ) {
      return (parsed as { answer: string }).answer.trim();
    }
  } catch {
    // plain text answer
  }
  return raw.trim();
}

/**
 * Supervisor: plan → delegate to workers → synthesize.
 * Decision rule: Groq returns a validated JSON plan naming which workers to invoke.
 */
export async function runSupervisor(task: string): Promise<SupervisorRunResult> {
  const trimmed = task.trim();
  if (!trimmed) {
    throw new Error('task must not be empty');
  }

  console.error(`[supervisor] planning for: ${trimmed.slice(0, 120)}`);
  const plan = await planTask(trimmed);
  console.error(
    `[supervisor] plan workers=${plan.workers.join(',')} rationale=${plan.rationale}`,
  );

  const workerResults = await executePlan(plan);
  console.error(`[supervisor] workers finished count=${workerResults.length}`);

  const answer = await synthesizeAnswer(trimmed, plan, workerResults);
  return { task: trimmed, plan, workerResults, answer };
}
