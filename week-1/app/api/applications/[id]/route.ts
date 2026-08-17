import { NextResponse } from 'next/server';

import { AppError, handleRouteError, jsonError } from '@/lib/api/errors';
import {
  applicationCompanyInclude,
  resolveCompanyId,
} from '@/lib/applications/company';
import { updateApplicationSchema } from '@/lib/applications/schema';
import { assertStatusTransition } from '@/lib/applications/status';
import { getSeedUserId } from '@/lib/applications/user';
import { prisma } from '@/lib/prisma';

interface RouteContext {
  params: Promise<{ id: string }>;
}

async function getOwnedApplication(id: string, userId: string) {
  return prisma.application.findFirst({
    where: { id, userId },
  });
}

/**
 * GET /api/applications/[id]
 * Returns one application including company + related interviews.
 */
export async function GET(
  _request: Request,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const userId = await getSeedUserId();

    const application = await prisma.application.findFirst({
      where: { id, userId },
      include: {
        ...applicationCompanyInclude,
        interviews: {
          orderBy: { scheduledDate: 'asc' },
        },
      },
    });

    if (!application) {
      return jsonError('Application not found.', 404);
    }

    return NextResponse.json(application);
  } catch (error) {
    return handleRouteError(error);
  }
}

/**
 * PATCH /api/applications/[id]
 * Partial update with status-transition validation.
 * Company can be updated via companyId or companyName (find-or-create).
 */
export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const userId = await getSeedUserId();

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('Invalid JSON body.', 400);
    }

    const parsed = updateApplicationSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        'Validation failed.',
        400,
        parsed.error.flatten().fieldErrors,
      );
    }

    const existing = await getOwnedApplication(id, userId);
    if (!existing) {
      return jsonError('Application not found.', 404);
    }

    if (parsed.data.status !== undefined) {
      try {
        assertStatusTransition(existing.status, parsed.data.status);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : 'Invalid status transition.';
        throw new AppError(message, 400);
      }
    }

    let companyId: string | undefined;
    if (
      parsed.data.companyId !== undefined ||
      parsed.data.companyName !== undefined
    ) {
      companyId = await resolveCompanyId({
        companyId: parsed.data.companyId,
        companyName: parsed.data.companyName,
      });
    }

    const application = await prisma.application.update({
      where: { id },
      data: {
        ...(companyId !== undefined ? { companyId } : {}),
        ...(parsed.data.role !== undefined ? { role: parsed.data.role } : {}),
        ...(parsed.data.status !== undefined
          ? { status: parsed.data.status }
          : {}),
        ...(parsed.data.appliedDate !== undefined
          ? { appliedDate: parsed.data.appliedDate }
          : {}),
        ...(parsed.data.notes !== undefined
          ? { notes: parsed.data.notes }
          : {}),
      },
      include: applicationCompanyInclude,
    });

    return NextResponse.json(application);
  } catch (error) {
    return handleRouteError(error);
  }
}

/**
 * DELETE /api/applications/[id]
 * Deletes the application (interviews cascade).
 */
export async function DELETE(
  _request: Request,
  context: RouteContext,
): Promise<NextResponse> {
  try {
    const { id } = await context.params;
    const userId = await getSeedUserId();

    const existing = await getOwnedApplication(id, userId);
    if (!existing) {
      return jsonError('Application not found.', 404);
    }

    await prisma.application.delete({ where: { id } });

    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
