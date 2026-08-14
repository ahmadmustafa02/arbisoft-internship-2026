import type { Metadata } from 'next';

import { PageContainer } from '@/components/page-container';
import { TodoList } from '@/components/todo-list';

export const metadata: Metadata = {
  title: 'Todos',
  description:
    'Todo list demo using RTK Query optimistic updates for add, toggle, and delete.',
};

export default function TodosPage() {
  return (
    <PageContainer>
      <div className="flex flex-col gap-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Todos</h1>
        <p className="max-w-2xl text-base leading-7 text-foreground/70">
          Mutations are optimistic: the UI updates immediately, then the
          in-memory API confirms after ~800ms. Include the word{' '}
          <code className="rounded bg-black/[.06] px-1.5 py-0.5 font-mono text-sm dark:bg-white/[.08]">
            fail
          </code>{' '}
          in a new todo to force a server error and watch the rollback.
        </p>
        <TodoList />
      </div>
    </PageContainer>
  );
}
