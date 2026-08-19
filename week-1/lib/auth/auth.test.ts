/**
 * @vitest-environment node
 */
import { Role } from '@prisma/client';
import { afterEach, describe, expect, it } from 'vitest';

import { AppError } from '@/lib/api/errors';
import { signAuthToken, verifyAuthToken } from '@/lib/auth/jwt';
import { requireAdmin, requireAuth } from '@/lib/auth/require-auth';
import { loginSchema, signupSchema } from '@/lib/schemas/auth';

describe('signupSchema', () => {
  it('accepts a valid signup payload', () => {
    const result = signupSchema.safeParse({
      email: 'New.User@Example.com',
      name: 'New User',
      password: 'SecurePass1',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe('new.user@example.com');
    }
  });

  it('rejects a weak password', () => {
    const result = signupSchema.safeParse({
      email: 'user@example.com',
      name: 'User',
      password: 'short1',
    });

    expect(result.success).toBe(false);
  });

  it('rejects password without a number', () => {
    const result = signupSchema.safeParse({
      email: 'user@example.com',
      name: 'User',
      password: 'NoNumbersHere',
    });

    expect(result.success).toBe(false);
  });
});

describe('loginSchema', () => {
  it('accepts email and password', () => {
    const result = loginSchema.safeParse({
      email: 'user@arbisoft.com',
      password: 'UserPass123!',
    });

    expect(result.success).toBe(true);
  });

  it('rejects empty password', () => {
    const result = loginSchema.safeParse({
      email: 'user@arbisoft.com',
      password: '',
    });

    expect(result.success).toBe(false);
  });
});

describe('JWT helpers', () => {
  const previousSecret = process.env.JWT_SECRET;

  afterEach(() => {
    process.env.JWT_SECRET = previousSecret;
  });

  it('signs and verifies a token with userId and role', async () => {
    process.env.JWT_SECRET = 'test-secret-at-least-16';

    const token = await signAuthToken({
      userId: 'user-abc',
      role: Role.ADMIN,
    });
    const payload = await verifyAuthToken(token);

    expect(payload).toEqual({ userId: 'user-abc', role: Role.ADMIN });
  });

  it('rejects an invalid token', async () => {
    process.env.JWT_SECRET = 'test-secret-at-least-16';

    await expect(verifyAuthToken('not-a-jwt')).rejects.toBeTruthy();
  });
});

describe('requireAuth / requireAdmin', () => {
  const previousSecret = process.env.JWT_SECRET;

  afterEach(() => {
    process.env.JWT_SECRET = previousSecret;
  });

  it('returns the authenticated user from a Bearer token', async () => {
    process.env.JWT_SECRET = 'test-secret-at-least-16';
    const token = await signAuthToken({
      userId: 'user-1',
      role: Role.USER,
    });

    const user = await requireAuth(
      new Request('http://localhost/api/applications', {
        headers: { Authorization: `Bearer ${token}` },
      }),
    );

    expect(user).toEqual({ id: 'user-1', role: Role.USER });
  });

  it('throws 401 when the Authorization header is missing', async () => {
    await expect(
      requireAuth(new Request('http://localhost/api/applications')),
    ).rejects.toMatchObject({ status: 401 });
  });

  it('throws 403 for non-admin users', () => {
    expect(() =>
      requireAdmin({ id: 'user-1', role: Role.USER }),
    ).toThrowError(AppError);

    try {
      requireAdmin({ id: 'user-1', role: Role.USER });
    } catch (error) {
      expect(error).toMatchObject({ status: 403 });
    }
  });

  it('allows ADMIN through requireAdmin', () => {
    expect(() =>
      requireAdmin({ id: 'admin-1', role: Role.ADMIN }),
    ).not.toThrow();
  });
});
