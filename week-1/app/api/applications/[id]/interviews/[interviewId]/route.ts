import { NextResponse } from 'next/server';

import { handleRouteError, jsonError } from '@/lib/api/errors';
import {
  requireInterviewForApplication,
  requireOwnedApplication,
} from '@/lib/applications/access';
import { updateInterviewSchema } from '@/lib/applications/interview-schema';
import { requireAuth } from '@/lib/auth/require-auth';
import { prisma } from '@/lib/prisma';

interface RouteContext {
  params: Promise<{ id: string; interviewId: string }>;
}

/**
 * PATCH /api/applications/[id]/interviews/[interviewId]
 * Updates an interview only if it belongs to an owned application.
 */
export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    const authUser = await requireAuth(request);
    const { id: applicationId, interviewId } = await context.params;
    await requireOwnedApplication(applicationId, authUser.id);
    await requireInterviewForApplication(applicationId, interviewId);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('Invalid JSON body.', 400);
    }

    const parsed = updateInterviewSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        'Validation failed.',
        400,
        parsed.error.flatten().fieldErrors,
      );
    }

    const interview = await prisma.interview.update({
      where: { id: interviewId },
      data: {
        ...(parsed.data.round !== undefined
          ? { round: parsed.data.round }
          : {}),
        ...(parsed.data.scheduledDate !== undefined
          ? { scheduledDate: parsed.data.scheduledDate }
          : {}),
        ...(parsed.data.notes !== undefined
          ? { notes: parsed.data.notes }
          : {}),
      },
    });

    return NextResponse.json(interview);
  } catch (error) {
    return handleRouteError(error);
  }
}

/**
 * DELETE /api/applications/[id]/interviews/[interviewId]
 * Deletes an interview only if it belongs to an owned application.
 */
export async function DELETE(
  request: Request,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    const authUser = await requireAuth(request);
    const { id: applicationId, interviewId } = await context.params;
    await requireOwnedApplication(applicationId, authUser.id);
    await requireInterviewForApplication(applicationId, interviewId);

    await prisma.interview.delete({ where: { id: interviewId } });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
