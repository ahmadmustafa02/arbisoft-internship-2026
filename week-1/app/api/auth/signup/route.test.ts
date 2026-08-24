/**
 * @vitest-environment node
 */
import { Role } from '@prisma/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { mockUserFindUnique, mockUserCreate } = vi.hoisted(() => ({
  mockUserFindUnique: vi.fn(),
  mockUserCreate: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: mockUserFindUnique,
      create: mockUserCreate,
    },
  },
}));

import { POST as signup } from '@/app/api/auth/signup/route';

const JWT_SECRET = 'test-secret-at-least-16';

describe('POST /api/auth/signup', () => {
  const previousSecret = process.env.JWT_SECRET;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.JWT_SECRET = JWT_SECRET;
  });

  afterEach(() => {
    process.env.JWT_SECRET = previousSecret;
  });

  it('creates a user and returns 201 with a token', async () => {
    mockUserFindUnique.mockResolvedValue(null);
    mockUserCreate.mockResolvedValue({
      id: 'user-new',
      email: 'new@example.com',
      name: 'New User',
      role: Role.USER,
      passwordHash: 'hashed',
      createdAt: new Date('2026-08-20T00:00:00.000Z'),
    });

    const response = await signup(
      new Request('http://localhost/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'New@Example.com',
          name: 'New User',
          password: 'SecurePass1',
        }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body.token).toEqual(expect.any(String));
    expect(body.token.length).toBeGreaterThan(20);
    expect(body.user).toMatchObject({
      id: 'user-new',
      email: 'new@example.com',
      name: 'New User',
      role: Role.USER,
    });
    expect(body.user.passwordHash).toBeUndefined();
    expect(mockUserCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: 'new@example.com',
          name: 'New User',
          role: Role.USER,
          passwordHash: expect.any(String),
        }),
      }),
    );
  });

  it('returns 409 when the email is already registered', async () => {
    mockUserFindUnique.mockResolvedValue({
      id: 'existing',
      email: 'taken@example.com',
    });

    const response = await signup(
      new Request('http://localhost/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: 'taken@example.com',
          name: 'Taken',
          password: 'SecurePass1',
        }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.error).toBe('An account with this email already exists.');
    expect(mockUserCreate).not.toHaveBeenCalled();
  });
});
