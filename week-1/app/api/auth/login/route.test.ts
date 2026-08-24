/**
 * @vitest-environment node
 */
import { Role } from '@prisma/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { hashPassword } from '@/lib/auth/password';

const { mockUserFindUnique } = vi.hoisted(() => ({
  mockUserFindUnique: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: mockUserFindUnique,
    },
  },
}));

import { POST as login } from '@/app/api/auth/login/route';

const JWT_SECRET = 'test-secret-at-least-16';
const PASSWORD = 'UserPass123!';

describe('POST /api/auth/login', () => {
  const previousSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = JWT_SECRET;
  });

  afterEach(() => {
    process.env.JWT_SECRET = previousSecret;
  });

  it('returns 200 with a token when credentials are valid', async () => {
    const passwordHash = await hashPassword(PASSWORD);
    mockUserFindUnique.mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
      name: 'Demo User',
      role: Role.USER,
      passwordHash,
      createdAt: new Date('2026-08-01T00:00:00.000Z'),
    });

    const response = await login(
      new Request('http://localhost/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'user@example.com',
          password: PASSWORD,
        }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.token).toEqual(expect.any(String));
    expect(body.token.length).toBeGreaterThan(20);
    expect(body.user).toMatchObject({
      id: 'user-1',
      email: 'user@example.com',
      role: Role.USER,
    });
    expect(body.user.passwordHash).toBeUndefined();
  });

  it('returns 401 when the password is wrong', async () => {
    const passwordHash = await hashPassword(PASSWORD);
    mockUserFindUnique.mockResolvedValue({
      id: 'user-1',
      email: 'user@example.com',
      name: 'Demo User',
      role: Role.USER,
      passwordHash,
      createdAt: new Date('2026-08-01T00:00:00.000Z'),
    });

    const response = await login(
      new Request('http://localhost/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'user@example.com',
          password: 'WrongPass999!',
        }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(401);
    expect(body.error).toBe('Invalid email or password.');
  });
});
