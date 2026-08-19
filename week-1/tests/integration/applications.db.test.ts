import { ApplicationStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';

import { resolveCompanyId } from '@/lib/applications/company';
import { assertStatusTransition } from '@/lib/applications/status';
import { prisma } from '@/lib/prisma';

describe('applications database integration', () => {
  it('persists an application via find-or-create company', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'integration@test.com',
        name: 'Integration Tester',
        passwordHash: 'test-hash-not-used-for-login',
      },
    });

    const companyId = await resolveCompanyId({ companyName: 'Real Co' });

    const application = await prisma.application.create({
      data: {
        companyId,
        role: 'Engineer',
        status: ApplicationStatus.APPLIED,
        appliedDate: new Date('2026-08-18'),
        userId: user.id,
      },
      include: { company: true },
    });

    const companies = await prisma.company.findMany();
    const stored = await prisma.application.findUnique({
      where: { id: application.id },
    });

    expect(companies).toHaveLength(1);
    expect(companies[0]?.name).toBe('Real Co');
    expect(stored?.companyId).toBe(companyId);
    expect(application.company.name).toBe('Real Co');

    // Second resolve should reuse the same company row (not create a duplicate).
    const again = await resolveCompanyId({ companyName: 'Real Co' });
    expect(again).toBe(companyId);
    expect(await prisma.company.count()).toBe(1);
  });

  it('creates a real interview relationship under an application', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'integration@test.com',
        name: 'Integration Tester',
        passwordHash: 'test-hash-not-used-for-login',
      },
    });
    const companyId = await resolveCompanyId({ companyName: 'Interview Co' });
    const application = await prisma.application.create({
      data: {
        companyId,
        role: 'SWE',
        status: ApplicationStatus.INTERVIEWING,
        appliedDate: new Date('2026-08-01'),
        userId: user.id,
      },
    });

    const interview = await prisma.interview.create({
      data: {
        applicationId: application.id,
        round: 'Technical',
        scheduledDate: new Date('2026-08-20T10:00:00.000Z'),
      },
    });

    const parent = await prisma.application.findUnique({
      where: { id: application.id },
      include: { interviews: true },
    });

    expect(parent?.interviews).toHaveLength(1);
    expect(parent?.interviews[0]?.id).toBe(interview.id);
    expect(parent?.interviews[0]?.round).toBe('Technical');
  });

  it('cascade-deletes interviews when the parent application is deleted', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'integration@test.com',
        name: 'Integration Tester',
        passwordHash: 'test-hash-not-used-for-login',
      },
    });
    const companyId = await resolveCompanyId({ companyName: 'Cascade Co' });
    const application = await prisma.application.create({
      data: {
        companyId,
        role: 'SWE',
        status: ApplicationStatus.APPLIED,
        appliedDate: new Date('2026-08-01'),
        userId: user.id,
      },
    });

    await prisma.interview.create({
      data: {
        applicationId: application.id,
        round: 'Phone Screen',
        scheduledDate: new Date('2026-08-12T14:00:00.000Z'),
      },
    });

    expect(await prisma.interview.count()).toBe(1);

    await prisma.application.delete({ where: { id: application.id } });

    expect(await prisma.application.count()).toBe(0);
    expect(await prisma.interview.count()).toBe(0);
    // Company remains (onDelete: Restrict / no cascade from Application → Company).
    expect(await prisma.company.count()).toBe(1);
  });

  it('rejects an invalid status transition before any update is applied', async () => {
    const user = await prisma.user.create({
      data: {
        email: 'integration@test.com',
        name: 'Integration Tester',
        passwordHash: 'test-hash-not-used-for-login',
      },
    });
    const companyId = await resolveCompanyId({ companyName: 'Status Co' });
    const application = await prisma.application.create({
      data: {
        companyId,
        role: 'SWE',
        status: ApplicationStatus.APPLIED,
        appliedDate: new Date('2026-08-01'),
        userId: user.id,
      },
    });

    expect(() =>
      assertStatusTransition(
        application.status,
        ApplicationStatus.OFFER,
      ),
    ).toThrow(/Invalid status transition from APPLIED to OFFER/);

    const unchanged = await prisma.application.findUnique({
      where: { id: application.id },
    });
    expect(unchanged?.status).toBe(ApplicationStatus.APPLIED);
  });
});
