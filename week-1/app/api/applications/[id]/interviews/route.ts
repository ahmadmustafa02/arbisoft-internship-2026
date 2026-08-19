import { NextResponse } from 'next/server';

import { handleRouteError, jsonError } from '@/lib/api/errors';
import { requireOwnedApplication } from '@/lib/applications/access';
import { createInterviewSchema } from '@/lib/applications/interview-schema';
import { requireAuth } from '@/lib/auth/require-auth';
import { prisma } from '@/lib/prisma';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/applications/[id]/interviews
 * Lists interviews for an application owned by the authenticated user.
 */
export async function GET(
  request: Request,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    const authUser = await requireAuth(request);
    const { id: applicationId } = await context.params;
    await requireOwnedApplication(applicationId, authUser.id);

    const interviews = await prisma.interview.findMany({
      where: { applicationId },
      orderBy: { scheduledDate: 'asc' },
    });

    return NextResponse.json(interviews);
  } catch (error) {
    return handleRouteError(error);
  }
}

/**
 * POST /api/applications/[id]/interviews
 * Creates an interview under an owned application (404 if parent missing).
 */
export async function POST(
  request: Request,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    const authUser = await requireAuth(request);
    const { id: applicationId } = await context.params;
    await requireOwnedApplication(applicationId, authUser.id);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('Invalid JSON body.', 400);
    }

    const parsed = createInterviewSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        'Validation failed.',
        400,
        parsed.error.flatten().fieldErrors,
      );
    }

    const interview = await prisma.interview.create({
      data: {
        applicationId,
        round: parsed.data.round,
        scheduledDate: parsed.data.scheduledDate,
        notes: parsed.data.notes ?? null,
      },
    });

    return NextResponse.json(interview, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
