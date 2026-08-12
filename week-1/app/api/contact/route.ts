import { NextResponse } from 'next/server';

import { contactFormSchema } from '@/lib/schemas/contact';

const SERVER_DELAY_MS = 500;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = contactFormSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Validation failed.',
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  await delay(SERVER_DELAY_MS);

  // Deterministic failure path for demos and tests: any email containing "fail@".
  if (parsed.data.email.includes('fail@')) {
    return NextResponse.json(
      { error: 'Simulated server failure. Please try again.' },
      { status: 502 },
    );
  }

  return NextResponse.json({
    ok: true,
    message: 'Message received successfully.',
  });
}
