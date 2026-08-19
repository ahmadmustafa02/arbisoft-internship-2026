import { beforeEach, describe, expect, it, vi } from 'vitest';

const {
  mockRequireAuth,
  mockRequireAdmin,
  mockResolveCompanyId,
  mockApplicationCreate,
  mockApplicationCount,
  mockApplicationFindMany,
  mockTransaction,
} = vi.hoisted(() => ({
  mockRequireAuth: vi.fn(),
  mockRequireAdmin: vi.fn(),
  mockResolveCompanyId: vi.fn(),
  mockApplicationCreate: vi.fn(),
  mockApplicationCount: vi.fn(),
  mockApplicationFindMany: vi.fn(),
  mockTransaction: vi.fn(),
}));

vi.mock('@/lib/auth/require-auth', () => ({
  requireAuth: mockRequireAuth,
  requireAdmin: mockRequireAdmin,
}));

vi.mock('@/lib/applications/company', () => ({
  resolveCompanyId: mockResolveCompanyId,
  applicationCompanyInclude: {
    company: { select: { id: true, name: true, website: true } },
  },
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    application: {
      create: mockApplicationCreate,
      count: mockApplicationCount,
      findMany: mockApplicationFindMany,
    },
    $transaction: mockTransaction,
  },
}));

import { AppError } from '@/lib/api/errors';
import { GET, POST } from '@/app/api/applications/route';

describe('GET /api/applications', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuth.mockResolvedValue({ id: 'user-1', role: 'USER' });
    mockTransaction.mockImplementation(async (ops: Promise<unknown>[]) =>
      Promise.all(ops),
    );
  });

  it('returns paginated data with metadata and uses skip/take/orderBy', async () => {
    const rows = [
      {
        id: 'app-1',
        role: 'Engineer',
        status: 'APPLIED',
        company: { id: 'c1', name: 'Acme', website: null },
      },
    ];
    mockApplicationCount.mockResolvedValue(5);
    mockApplicationFindMany.mockResolvedValue(rows);

    const response = await GET(
      new Request(
        'http://localhost/api/applications?page=2&pageSize=2&sortBy=createdAt&sortOrder=asc',
      ),
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body).toEqual({
      data: rows,
      pagination: {
        page: 2,
        pageSize: 2,
        totalCount: 5,
        totalPages: 3,
      },
    });
    expect(mockApplicationFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { userId: 'user-1' },
        orderBy: { createdAt: 'asc' },
        skip: 2,
        take: 2,
      }),
    );
    expect(mockRequireAdmin).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid pagination query params', async () => {
    const response = await GET(
      new Request('http://localhost/api/applications?page=0'),
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe('Invalid query parameters.');
    expect(mockApplicationFindMany).not.toHaveBeenCalled();
  });

  it('returns 401 when authentication is missing', async () => {
    mockRequireAuth.mockRejectedValue(
      new AppError('Authentication required.', 401),
    );

    const response = await GET(
      new Request('http://localhost/api/applications'),
    );

    expect(response.status).toBe(401);
    expect(mockApplicationFindMany).not.toHaveBeenCalled();
  });

  it('returns 403 when a USER requests all=true', async () => {
    mockRequireAuth.mockResolvedValue({ id: 'user-1', role: 'USER' });
    mockRequireAdmin.mockImplementation(() => {
      throw new AppError('Admin privileges required.', 403);
    });

    const response = await GET(
      new Request('http://localhost/api/applications?all=true'),
    );

    expect(response.status).toBe(403);
    expect(mockRequireAdmin).toHaveBeenCalled();
    expect(mockApplicationFindMany).not.toHaveBeenCalled();
  });

  it('lists across users when ADMIN requests all=true', async () => {
    mockRequireAuth.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });
    mockRequireAdmin.mockImplementation(() => undefined);
    mockApplicationCount.mockResolvedValue(1);
    mockApplicationFindMany.mockResolvedValue([]);

    const response = await GET(
      new Request('http://localhost/api/applications?all=true'),
    );

    expect(response.status).toBe(200);
    expect(mockRequireAdmin).toHaveBeenCalled();
    expect(mockApplicationFindMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {},
      }),
    );
  });
});

describe('POST /api/applications', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuth.mockResolvedValue({ id: 'user-1', role: 'USER' });
    mockResolveCompanyId.mockResolvedValue('company-1');
  });

  it('creates an application and returns 201', async () => {
    const created = {
      id: 'app-new',
      companyId: 'company-1',
      role: 'SWE Intern',
      status: 'APPLIED',
      company: { id: 'company-1', name: 'Demo Inc', website: null },
    };
    mockApplicationCreate.mockResolvedValue(created);

    const response = await POST(
      new Request('http://localhost/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          companyName: 'Demo Inc',
          role: 'SWE Intern',
          appliedDate: '2026-08-17',
        }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(body).toEqual(created);
    expect(mockResolveCompanyId).toHaveBeenCalledWith({
      companyId: undefined,
      companyName: 'Demo Inc',
    });
    expect(mockApplicationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ userId: 'user-1' }),
      }),
    );
  });

  it('returns 400 when validation fails', async () => {
    const response = await POST(
      new Request('http://localhost/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'Engineer' }),
      }),
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe('Validation failed.');
    expect(mockApplicationCreate).not.toHaveBeenCalled();
  });
});
