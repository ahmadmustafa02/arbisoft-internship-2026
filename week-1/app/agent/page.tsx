import type { Metadata } from 'next';

import { AgentPanel } from '@/components/agent-panel';
import { PageContainer } from '@/components/page-container';

export const metadata: Metadata = {
  title: 'Research Agent',
  description:
    'Week 4 core agent loop — Groq tool calling with web search (Day 3).',
};

export default function AgentPage() {
  return (
    <PageContainer>
      <div className="flex flex-col gap-6 py-8">
        <h1 className="text-3xl font-semibold tracking-tight">
          Research agent
        </h1>
        <p className="max-w-2xl text-base leading-7 text-foreground/70">
          Core loop only (think → act → observe) with Groq and a{' '}
          <code className="rounded bg-black/[.06] px-1.5 py-0.5 font-mono text-sm dark:bg-white/[.08]">
            search_web
          </code>{' '}
          tool. Memory, hooks, and file plugins land tomorrow.
        </p>
        <AgentPanel />
      </div>
    </PageContainer>
  );
}
