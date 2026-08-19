import { ApplicationStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';

import {
  createApplicationSchema,
  listApplicationsQuerySchema,
  updateApplicationSchema,
} from '@/lib/applications/schema';

describe('createApplicationSchema', () => {
  it('accepts a valid payload with companyName', () => {
    const result = createApplicationSchema.safeParse({
      companyName: 'Acme Corp',
      role: 'Frontend Engineer',
      appliedDate: '2026-08-01',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe(ApplicationStatus.APPLIED);
      expect(result.data.companyName).toBe('Acme Corp');
    }
  });

  it('accepts a valid payload with companyId', () => {
    const result = createApplicationSchema.safeParse({
      companyId: 'company-1',
      role: 'Backend Engineer',
      appliedDate: '2026-08-01',
      status: ApplicationStatus.INTERVIEWING,
    });

    expect(result.success).toBe(true);
  });

  it('rejects when neither companyId nor companyName is provided', () => {
    const result = createApplicationSchema.safeParse({
      role: 'Engineer',
      appliedDate: '2026-08-01',
    });

    expect(result.success).toBe(false);
  });

  it('rejects when both companyId and companyName are provided', () => {
    const result = createApplicationSchema.safeParse({
      companyId: 'company-1',
      companyName: 'Acme',
      role: 'Engineer',
      appliedDate: '2026-08-01',
    });

    expect(result.success).toBe(false);
  });

  it('rejects an empty role', () => {
    const result = createApplicationSchema.safeParse({
      companyName: 'Acme',
      role: '   ',
      appliedDate: '2026-08-01',
    });

    expect(result.success).toBe(false);
  });

  it('rejects an invalid status', () => {
    const result = createApplicationSchema.safeParse({
      companyName: 'Acme',
      role: 'Engineer',
      appliedDate: '2026-08-01',
      status: 'HIRED',
    });

    expect(result.success).toBe(false);
  });
});

describe('updateApplicationSchema', () => {
  it('accepts a partial update', () => {
    const result = updateApplicationSchema.safeParse({
      status: ApplicationStatus.REJECTED,
    });

    expect(result.success).toBe(true);
  });

  it('rejects an empty update object', () => {
    const result = updateApplicationSchema.safeParse({});

    expect(result.success).toBe(false);
  });

  it('rejects both companyId and companyName', () => {
    const result = updateApplicationSchema.safeParse({
      companyId: 'c1',
      companyName: 'Acme',
    });

    expect(result.success).toBe(false);
  });
});

describe('listApplicationsQuerySchema', () => {
  it('applies defaults when params are omitted', () => {
    const result = listApplicationsQuerySchema.safeParse({});

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        page: 1,
        pageSize: 10,
        sortBy: 'appliedDate',
        sortOrder: 'desc',
        status: undefined,
        all: false,
      });
    }
  });

  it('parses string query values into typed fields', () => {
    const result = listApplicationsQuerySchema.safeParse({
      page: '2',
      pageSize: '5',
      sortBy: 'createdAt',
      sortOrder: 'asc',
      status: 'APPLIED',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.page).toBe(2);
      expect(result.data.pageSize).toBe(5);
      expect(result.data.sortBy).toBe('createdAt');
      expect(result.data.sortOrder).toBe('asc');
      expect(result.data.status).toBe(ApplicationStatus.APPLIED);
    }
  });

  it('parses all=true for admin list queries', () => {
    const result = listApplicationsQuerySchema.safeParse({ all: 'true' });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.all).toBe(true);
    }
  });

  it('rejects page < 1', () => {
    expect(listApplicationsQuerySchema.safeParse({ page: '0' }).success).toBe(
      false,
    );
  });

  it('rejects non-numeric page', () => {
    expect(listApplicationsQuerySchema.safeParse({ page: 'abc' }).success).toBe(
      false,
    );
  });

  it('rejects pageSize above the max', () => {
    expect(
      listApplicationsQuerySchema.safeParse({ pageSize: '51' }).success,
    ).toBe(false);
  });

  it('rejects an invalid sortBy', () => {
    expect(
      listApplicationsQuerySchema.safeParse({ sortBy: 'company' }).success,
    ).toBe(false);
  });

  it('rejects an invalid sortOrder', () => {
    expect(
      listApplicationsQuerySchema.safeParse({ sortOrder: 'newest' }).success,
    ).toBe(false);
  });
});
