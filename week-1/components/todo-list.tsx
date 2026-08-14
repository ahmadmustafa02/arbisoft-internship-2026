'use client';

import { useState, type FormEvent } from 'react';

import { useToast } from '@/components/toast-context';
import {
  useAddTodoMutation,
  useDeleteTodoMutation,
  useGetTodosQuery,
  useToggleTodoMutation,
} from '@/lib/store/api';

export function TodoList() {
  const { showToast } = useToast();
  const {
    data: todos = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetTodosQuery();
  const [addTodo, { isLoading: isAdding }] = useAddTodoMutation();
  const [toggleTodo] = useToggleTodoMutation();
  const [deleteTodo] = useDeleteTodoMutation();
  const [text, setText] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  async function handleAdd(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setFormError('Todo text is required.');
      return;
    }

    setFormError(null);
    setText('');

    try {
      await addTodo({ text: trimmed }).unwrap();
      showToast({
        message: 'Todo added.',
        variant: 'success',
      });
    } catch {
      setFormError(
        'Add failed — the optimistic item was rolled back. Try without "fail" in the text.',
      );
      showToast({
        message: "Couldn't add todo, please try again.",
        variant: 'error',
      });
    }
  }

  async function handleToggle(id: string, completed: boolean): Promise<void> {
    try {
      await toggleTodo({ id, completed }).unwrap();
    } catch {
      showToast({
        message: "Couldn't update todo, please try again.",
        variant: 'error',
      });
    }
  }

  async function handleDelete(id: string): Promise<void> {
    try {
      await deleteTodo(id).unwrap();
    } catch {
      showToast({
        message: "Couldn't delete todo, please try again.",
        variant: 'error',
      });
    }
  }

  return (
    <div className="flex w-full max-w-xl flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            void refetch();
          }}
          disabled={isFetching}
          className="rounded-full border border-black/15 px-4 py-2 text-sm font-medium transition-colors hover:bg-black/[.04] disabled:cursor-not-allowed disabled:opacity-40 dark:border-white/20 dark:hover:bg-white/[.06]"
        >
          {isFetching && !isLoading ? 'Refreshing…' : 'Refresh'}
        </button>
        <p className="text-xs text-foreground/50">
          Manual refetch — same path tag invalidation uses after a successful
          mutation.
        </p>
      </div>

      <form onSubmit={handleAdd} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="todo-text" className="sr-only">
          New todo
        </label>
        <input
          id="todo-text"
          type="text"
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="What needs doing?"
          className="flex-1 rounded-md border border-black/15 bg-background px-3 py-2 text-sm outline-none transition-colors focus:border-foreground dark:border-white/20"
        />
        <button
          type="submit"
          disabled={isAdding}
          className="rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isAdding ? 'Adding…' : 'Add'}
        </button>
      </form>

      {formError ? (
        <p role="alert" className="text-sm text-red-600">
          {formError}
        </p>
      ) : null}

      {isLoading ? (
        <p className="text-sm text-foreground/60">Loading todos…</p>
      ) : null}

      {isError ? (
        <p role="alert" className="text-sm text-red-600">
          Failed to load todos
          {error && 'status' in error ? ` (${String(error.status)})` : ''}.
        </p>
      ) : null}

      {!isLoading && !isError ? (
        <ul className="flex flex-col gap-2" aria-label="Todo list">
          {todos.length === 0 ? (
            <li className="text-sm text-foreground/60">No todos yet.</li>
          ) : (
            todos.map((todo) => (
              <li
                key={todo.id}
                className="flex items-center gap-3 rounded-md border border-black/10 px-3 py-2 dark:border-white/10"
              >
                <input
                  id={`todo-${todo.id}`}
                  type="checkbox"
                  checked={todo.completed}
                  onChange={(event) => {
                    void handleToggle(todo.id, event.target.checked);
                  }}
                  className="size-4 accent-foreground"
                />
                <label
                  htmlFor={`todo-${todo.id}`}
                  className={`flex-1 text-sm ${
                    todo.completed
                      ? 'text-foreground/50 line-through'
                      : 'text-foreground'
                  }`}
                >
                  {todo.text}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    void handleDelete(todo.id);
                  }}
                  className="text-sm text-foreground/60 transition-colors hover:text-red-600"
                  aria-label={`Delete ${todo.text}`}
                >
                  Delete
                </button>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
