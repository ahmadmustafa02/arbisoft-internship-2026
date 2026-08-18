import { NextResponse } from 'next/server';

import { createTodo, delay, listTodos } from '@/lib/todos/memory';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export async function GET(): Promise<NextResponse> {
  await delay();
  return NextResponse.json(listTodos());
}

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const text =
    isRecord(body) && typeof body.text === 'string' ? body.text.trim() : '';

  if (!text) {
    return NextResponse.json({ error: 'Text is required.' }, { status: 400 });
  }

  await delay();

  // Deterministic failure for optimistic-rollback demos.
  if (text.toLowerCase().includes('fail')) {
    return NextResponse.json(
      { error: 'Simulated server failure. Please try again.' },
      { status: 502 },
    );
  }

  return NextResponse.json(createTodo(text), { status: 201 });
}
