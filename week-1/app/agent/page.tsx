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
          Core loop with live NDJSON streaming — watch Thinking → Searching →
          results as the agent works. Memory, hooks, and file plugins still land
          next.
        </p>
        <AgentPanel />
      </div>
    </PageContainer>
  );
}
