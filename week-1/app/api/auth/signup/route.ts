import { NextResponse } from 'next/server';
import { Role } from '@prisma/client';

import { AppError, handleRouteError, jsonError } from '@/lib/api/errors';
import { signAuthToken } from '@/lib/auth/jwt';
import { hashPassword } from '@/lib/auth/password';
import { toPublicUser } from '@/lib/auth/public-user';
import { signupSchema } from '@/lib/schemas/auth';
import { prisma } from '@/lib/prisma';

/**
 * POST /api/auth/signup
 * Creates a USER account with a bcrypt-hashed password and returns a JWT.
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('Invalid JSON body.', 400);
    }

    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        'Validation failed.',
        400,
        parsed.error.flatten().fieldErrors,
      );
    }

    const { email, name, password } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new AppError('An account with this email already exists.', 409);
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        role: Role.USER,
      },
    });

    const token = await signAuthToken({
      userId: user.id,
      role: user.role,
    });

    return NextResponse.json(
      {
        token,
        user: toPublicUser(user),
      },
      { status: 201 },
    );
  } catch (error) {
    return handleRouteError(error);
  }
}
