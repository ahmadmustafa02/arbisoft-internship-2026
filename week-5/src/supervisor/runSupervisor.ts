import {
  getActiveTrace,
  withTraceRun,
} from '../tracing/trace.js';
import type { TraceEvent } from '../tracing/trace.js';
import { runApplicationsWorker } from '../workers/applicationsWorker.js';
import { runSearchWorker } from '../workers/searchWorker.js';
import {
  supervisorPlanSchema,
  type SupervisorPlan,
  type SupervisorRunResult,
} from './types.js';
import { groqJsonCompletion } from '../llm/groq.js';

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
  const trace = getActiveTrace();
  const jobs: Array<Promise<unknown>> = [];

  if (plan.workers.includes('search_worker') && plan.searchQuery) {
    trace?.record({
      agent: 'supervisor',
      type: 'supervisor_delegate',
      summary: `delegate search_worker query=${plan.searchQuery}`,
    });
    jobs.push(runSearchWorker(plan.searchQuery));
  }

  if (plan.workers.includes('applications_worker')) {
    trace?.record({
      agent: 'supervisor',
      type: 'supervisor_delegate',
      summary: `delegate applications_worker list=${Boolean(plan.listApplications)} id=${plan.applicationId ?? '-'}`,
    });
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
 * Tracing wraps the whole graph via withTraceRun + tracedToolCall in workers.
 */
export async function runSupervisor(task: string): Promise<SupervisorRunResult> {
  const trimmed = task.trim();
  if (!trimmed) {
    throw new Error('task must not be empty');
  }

  const { result, trace } = await withTraceRun(trimmed, async (active) => {
    const plan = await planTask(trimmed);
    active.record({
      agent: 'supervisor',
      type: 'supervisor_plan',
      summary: `workers=${plan.workers.join(',')}`,
      detail: plan,
    });

    const workerResults = await executePlan(plan);
    const answer = await synthesizeAnswer(trimmed, plan, workerResults);
    active.record({
      agent: 'supervisor',
      type: 'supervisor_answer',
      summary: answer.slice(0, 160),
    });

    return { task: trimmed, plan, workerResults, answer };
  });

  return {
    ...result,
    trace: {
      runId: trace.runId,
      path: trace.path,
      events: trace.events as TraceEvent[],
    },
  };
}
