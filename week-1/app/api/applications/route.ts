import { NextResponse } from 'next/server';

import { handleRouteError, jsonError } from '@/lib/api/errors';
import {
  applicationCompanyInclude,
  resolveCompanyId,
} from '@/lib/applications/company';
import {
  createApplicationSchema,
  listApplicationsQuerySchema,
} from '@/lib/applications/schema';
import { getSeedUserId } from '@/lib/applications/user';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/applications?page=1&pageSize=10&sortBy=appliedDate&sortOrder=desc&status=APPLIED
 * Paginated list for the seeded user (Week 2 — no auth yet).
 */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const userId = await getSeedUserId();
    const { searchParams } = new URL(request.url);

    const rawQuery = {
      page: searchParams.get('page') ?? undefined,
      pageSize: searchParams.get('pageSize') ?? undefined,
      sortBy: searchParams.get('sortBy') ?? undefined,
      sortOrder: searchParams.get('sortOrder') ?? undefined,
      status: searchParams.get('status') ?? undefined,
    };

    const parsed = listApplicationsQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      return jsonError(
        'Invalid query parameters.',
        400,
        parsed.error.flatten().fieldErrors,
      );
    }

    const { page, pageSize, sortBy, sortOrder, status } = parsed.data;
    const where = {
      userId,
      ...(status ? { status } : {}),
    };

    const [totalCount, data] = await prisma.$transaction([
      prisma.application.count({ where }),
      prisma.application.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          ...applicationCompanyInclude,
          _count: { select: { interviews: true } },
        },
      }),
    ]);

    const totalPages = totalCount === 0 ? 0 : Math.ceil(totalCount / pageSize);

    return NextResponse.json({
      data,
      pagination: {
        page,
        pageSize,
        totalCount,
        totalPages,
      },
    });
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
