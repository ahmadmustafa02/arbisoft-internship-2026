import { ApplicationStatus } from '@prisma/client';
import { NextResponse } from 'next/server';

import { AppError, handleRouteError, jsonError } from '@/lib/api/errors';
import {
  applicationCompanyInclude,
  resolveCompanyId,
} from '@/lib/applications/company';
import { createApplicationSchema } from '@/lib/applications/schema';
import { getSeedUserId } from '@/lib/applications/user';
import { prisma } from '@/lib/prisma';

function parseStatusFilter(
  value: string | null,
): ApplicationStatus | undefined {
  if (!value) {
    return undefined;
  }

  if (!Object.values(ApplicationStatus).includes(value as ApplicationStatus)) {
    throw new AppError(
      `Invalid status filter "${value}". Expected one of: ${Object.values(ApplicationStatus).join(', ')}.`,
      400,
    );
  }

  return value as ApplicationStatus;
}

/**
 * GET /api/applications?status=APPLIED
 * Lists applications for the seeded user (Week 2 — no auth yet).
 */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const userId = await getSeedUserId();
    const { searchParams } = new URL(request.url);
    const status = parseStatusFilter(searchParams.get('status'));

    const applications = await prisma.application.findMany({
      where: {
        userId,
        ...(status ? { status } : {}),
      },
      orderBy: { appliedDate: 'desc' },
      include: {
        ...applicationCompanyInclude,
        _count: { select: { interviews: true } },
      },
    });

    return NextResponse.json(applications);
  } catch (error) {
    return handleRouteError(error);
  }
}

/**
 * POST /api/applications
 * Creates an application owned by the seeded user.
 * Accepts companyId or companyName (find-or-create).
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('Invalid JSON body.', 400);
    }

    const parsed = createApplicationSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        'Validation failed.',
        400,
        parsed.error.flatten().fieldErrors,
      );
    }

    const userId = await getSeedUserId();
    const companyId = await resolveCompanyId({
      companyId: parsed.data.companyId,
      companyName: parsed.data.companyName,
    });

    const application = await prisma.application.create({
      data: {
        companyId,
        role: parsed.data.role,
        status: parsed.data.status,
        appliedDate: parsed.data.appliedDate,
        notes: parsed.data.notes ?? null,
        userId,
      },
      include: applicationCompanyInclude,
    });

    return NextResponse.json(application, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
