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
import { requireAdmin, requireAuth } from '@/lib/auth/require-auth';
import { prisma } from '@/lib/prisma';

/**
 * GET /api/applications?page=1&pageSize=10&sortBy=appliedDate&sortOrder=desc&status=APPLIED&all=true
 * Default: authenticated user's applications only.
 * ?all=true: ADMIN only — every user's applications (403 for USER).
 */
export async function GET(request: Request): Promise<NextResponse> {
  try {
    const authUser = await requireAuth(request);
    const { searchParams } = new URL(request.url);

    const rawQuery = {
      page: searchParams.get('page') ?? undefined,
      pageSize: searchParams.get('pageSize') ?? undefined,
      sortBy: searchParams.get('sortBy') ?? undefined,
      sortOrder: searchParams.get('sortOrder') ?? undefined,
      status: searchParams.get('status') ?? undefined,
      all: searchParams.get('all') ?? undefined,
    };

    const parsed = listApplicationsQuerySchema.safeParse(rawQuery);
    if (!parsed.success) {
      return jsonError(
        'Invalid query parameters.',
        400,
        parsed.error.flatten().fieldErrors,
      );
    }

    const { page, pageSize, sortBy, sortOrder, status, all } = parsed.data;

    if (all) {
      requireAdmin(authUser);
    }

    const where = {
      ...(all ? {} : { userId: authUser.id }),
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
 * Creates an application owned by the authenticated user.
 * Accepts companyId or companyName (find-or-create).
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const authUser = await requireAuth(request);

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
        userId: authUser.id,
      },
      include: applicationCompanyInclude,
    });

    return NextResponse.json(application, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
