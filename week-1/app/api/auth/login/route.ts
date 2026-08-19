import { NextResponse } from 'next/server';

import { AppError, handleRouteError, jsonError } from '@/lib/api/errors';
import { signAuthToken } from '@/lib/auth/jwt';
import { verifyPassword } from '@/lib/auth/password';
import { toPublicUser } from '@/lib/auth/public-user';
import { loginSchema } from '@/lib/schemas/auth';
import { prisma } from '@/lib/prisma';

/**
 * POST /api/auth/login
 * Verifies credentials and returns a JWT (userId + role in payload).
 */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonError('Invalid JSON body.', 400);
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        'Validation failed.',
        400,
        parsed.error.flatten().fieldErrors,
      );
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });

    // Same message whether email or password is wrong — avoid account enumeration.
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new AppError('Invalid email or password.', 401);
    }

    const token = await signAuthToken({
      userId: user.id,
      role: user.role,
    });

    return NextResponse.json({
      token,
      user: toPublicUser(user),
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
