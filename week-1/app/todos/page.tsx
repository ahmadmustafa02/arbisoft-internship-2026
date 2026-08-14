import type { Metadata } from 'next';

import { PageContainer } from '@/components/page-container';
import { TodoList } from '@/components/todo-list';

export const metadata: Metadata = {
  title: 'Todos',
  description:
    'Todo list demo using RTK Query optimistic updates and tag-based cache invalidation.',
};

export default function TodosPage() {
  return (
    <PageContainer>
      <div className="flex flex-col gap-6 py-16">
        <h1 className="text-3xl font-semibold tracking-tight">Todos</h1>
        <p className="max-w-2xl text-base leading-7 text-foreground/70">
          Mutations are optimistic (UI updates immediately), then{' '}
          <code className="rounded bg-black/[.06] px-1.5 py-0.5 font-mono text-sm dark:bg-white/[.08]">
            invalidatesTags
          </code>{' '}
          refetches the list after success so the cache matches the server. The
          in-memory API waits ~800ms — watch Network for POST/PATCH/DELETE then
          a follow-up GET. Use{' '}
          <strong className="font-medium text-foreground">Refresh</strong> to
          refetch without a mutation. Include{' '}
          <code className="rounded bg-black/[.06] px-1.5 py-0.5 font-mono text-sm dark:bg-white/[.08]">
            fail
          </code>{' '}
          in a new todo to force an error and watch optimistic rollback (no
          invalidation refetch on failure).
        </p>
        <TodoList />
      </div>
    </PageContainer>
  );
}
