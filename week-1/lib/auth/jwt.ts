import { Role } from '@prisma/client';
import { SignJWT, jwtVerify } from 'jose';

import { AppError } from '@/lib/api/errors';

export interface AuthTokenPayload {
  userId: string;
  role: Role;
}

const JWT_EXPIRY = '1h';

function getJwtSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 16) {
    throw new AppError(
      'JWT_SECRET is missing or too short (min 16 characters).',
      500,
    );
  }
  return new TextEncoder().encode(secret);
}

/**
 * Issues a signed JWT with userId (subject) and role in the payload.
 */
export async function signAuthToken(
  payload: AuthTokenPayload,
): Promise<string> {
  return new SignJWT({ role: payload.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(JWT_EXPIRY)
    .sign(getJwtSecretKey());
}

/**
 * Verifies signature + expiry and returns { userId, role }.
 * Throws on invalid/expired tokens (callers map to 401).
 */
export async function verifyAuthToken(
  token: string,
): Promise<AuthTokenPayload> {
  const { payload } = await jwtVerify(token, getJwtSecretKey());

  const userId = payload.sub;
  const role = payload.role;

  if (typeof userId !== 'string' || userId.length === 0) {
    throw new Error('Token missing subject (userId).');
  }

  if (role !== Role.USER && role !== Role.ADMIN) {
    throw new Error('Token missing or invalid role.');
  }

  return { userId, role };
}
