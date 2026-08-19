import { ApplicationStatus } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockRequireAuth, mockFindFirst, mockUpdate, mockDelete } = vi.hoisted(
  () => ({
    mockRequireAuth: vi.fn(),
    mockFindFirst: vi.fn(),
    mockUpdate: vi.fn(),
    mockDelete: vi.fn(),
  }),
);

vi.mock('@/lib/auth/require-auth', () => ({
  requireAuth: mockRequireAuth,
}));

vi.mock('@/lib/applications/company', () => ({
  resolveCompanyId: vi.fn(),
  applicationCompanyInclude: {
    company: { select: { id: true, name: true, website: true } },
  },
}));

vi.mock('@/lib/prisma', () => ({
  prisma: {
    application: {
      findFirst: mockFindFirst,
      update: mockUpdate,
      delete: mockDelete,
    },
  },
}));

import { DELETE, GET, PATCH } from '@/app/api/applications/[id]/route';

describe('GET /api/applications/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuth.mockResolvedValue({ id: 'user-1', role: 'USER' });
  });

  it('returns 404 when the application does not exist', async () => {
    mockFindFirst.mockResolvedValue(null);

    const response = await GET(
      new Request('http://localhost/api/applications/missing'),
      {
        params: Promise.resolve({ id: 'missing' }),
      },
    );
    const body = await response.json();

    expect(response.status).toBe(404);
    expect(body.error).toBe('Application not found.');
  });

  it('returns the application when found', async () => {
    const application = {
      id: 'app-1',
      status: ApplicationStatus.APPLIED,
      interviews: [],
      company: { id: 'c1', name: 'Acme', website: null },
    };
    mockFindFirst.mockResolvedValue(application);

    const response = await GET(
      new Request('http://localhost/api/applications/app-1'),
      {
        params: Promise.resolve({ id: 'app-1' }),
      },
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(application);
  });
});

describe('PATCH /api/applications/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuth.mockResolvedValue({ id: 'user-1', role: 'USER' });
  });

  it('returns 404 for a missing application', async () => {
    mockFindFirst.mockResolvedValue(null);

    const response = await PATCH(
      new Request('http://localhost/api/applications/missing', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'INTERVIEWING' }),
      }),
      { params: Promise.resolve({ id: 'missing' }) },
    );

    expect(response.status).toBe(404);
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  it('returns 400 for an invalid status transition', async () => {
    mockFindFirst.mockResolvedValue({
      id: 'app-1',
      status: ApplicationStatus.APPLIED,
    });

    const response = await PATCH(
      new Request('http://localhost/api/applications/app-1', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'OFFER' }),
      }),
      { params: Promise.resolve({ id: 'app-1' }) },
    );
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toMatch(
      /Invalid status transition from APPLIED to OFFER/,
    );
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});

describe('DELETE /api/applications/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuth.mockResolvedValue({ id: 'user-1', role: 'USER' });
  });

  it('returns 404 for a missing application', async () => {
    mockFindFirst.mockResolvedValue(null);

    const response = await DELETE(
      new Request('http://localhost/api/applications/missing', {
        method: 'DELETE',
      }),
      { params: Promise.resolve({ id: 'missing' }) },
    );

    expect(response.status).toBe(404);
    expect(mockDelete).not.toHaveBeenCalled();
  });
});
