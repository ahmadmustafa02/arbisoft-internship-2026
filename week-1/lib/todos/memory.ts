import type { Todo } from '@/types/todo';

const DELAY_MS = 800;

let todos: Todo[] = [
  { id: '1', text: 'Learn RTK Query optimistic updates', completed: false },
  { id: '2', text: 'Ship Week 1 todos demo', completed: true },
];
let nextId = 3;

export function getTodosMemoryDelayMs(): number {
  return DELAY_MS;
}

export function delay(ms: number = DELAY_MS): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function listTodos(): Todo[] {
  return todos.map((todo) => ({ ...todo }));
}

export function createTodo(text: string): Todo {
  const todo: Todo = {
    id: String(nextId),
    text: text.trim(),
    completed: false,
  };
  nextId += 1;
  todos = [...todos, todo];
  return { ...todo };
}

export function updateTodo(
  id: string,
  patch: Partial<Pick<Todo, 'text' | 'completed'>>,
): Todo | null {
  const index = todos.findIndex((todo) => todo.id === id);
  if (index === -1) {
    return null;
  }

  const current = todos[index];
  if (!current) {
    return null;
  }

  const updated: Todo = {
    ...current,
    ...patch,
  };
  todos = [...todos.slice(0, index), updated, ...todos.slice(index + 1)];
  return { ...updated };
}

export function deleteTodo(id: string): boolean {
  const before = todos.length;
  todos = todos.filter((todo) => todo.id !== id);
  return todos.length < before;
}

/** Test helper — reset memory between Vitest cases if needed. */
export function resetTodosMemory(seed?: Todo[]): void {
  todos = seed
    ? seed.map((todo) => ({ ...todo }))
    : [
        {
          id: '1',
          text: 'Learn RTK Query optimistic updates',
          completed: false,
        },
        { id: '2', text: 'Ship Week 1 todos demo', completed: true },
      ];
  nextId =
    todos.reduce((max, todo) => Math.max(max, Number(todo.id) || 0), 0) + 1;
}
