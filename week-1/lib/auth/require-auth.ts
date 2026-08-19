import type { Role } from '@prisma/client';

import { AppError } from '@/lib/api/errors';
import { verifyAuthToken } from '@/lib/auth/jwt';

export interface AuthenticatedUser {
  id: string;
  role: Role;
}

/**
 * Authentication: proves identity via Bearer JWT.
 * Does not check ownership or admin privileges — that is authorization.
 */
export async function requireAuth(
  request: Request,
): Promise<AuthenticatedUser> {
  const header = request.headers.get('authorization');
  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError('Authentication required.', 401);
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    throw new AppError('Authentication required.', 401);
  }

  try {
    const payload = await verifyAuthToken(token);
    return { id: payload.userId, role: payload.role };
  } catch (error) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError('Invalid or expired token.', 401);
  }
}

/**
 * Authorization: caller is authenticated AND has ADMIN role.
 */
export function requireAdmin(user: AuthenticatedUser): void {
  if (user.role !== 'ADMIN') {
    throw new AppError('Admin privileges required.', 403);
  }
}
