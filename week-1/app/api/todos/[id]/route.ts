import { NextResponse } from 'next/server';

import { delay, deleteTodo, updateTodo } from '@/lib/todos/memory';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<NextResponse> {
  const { id } = await context.params;
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const completed =
    typeof body === 'object' &&
    body !== null &&
    'completed' in body &&
    typeof (body as { completed: unknown }).completed === 'boolean'
      ? (body as { completed: boolean }).completed
      : null;

  if (completed === null) {
    return NextResponse.json(
      { error: 'completed boolean is required.' },
      { status: 400 },
    );
  }

  await delay();

  const updated = updateTodo(id, { completed });
  if (!updated) {
    return NextResponse.json({ error: 'Todo not found.' }, { status: 404 });
  }

  return NextResponse.json(updated);
}

export async function DELETE(
  _request: Request,
  context: RouteContext,
): Promise<NextResponse> {
  const { id } = await context.params;

  await delay();

  const deleted = deleteTodo(id);
  if (!deleted) {
    return NextResponse.json({ error: 'Todo not found.' }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
