import { afterAll, beforeEach } from 'vitest';

import { prisma } from '@/lib/prisma';

/**
 * Empty all tables before each test so cases stay isolated
 * while keeping the migrated schema intact.
 */
beforeEach(async () => {
  await prisma.toolCallLog.deleteMany();
  await prisma.fact.deleteMany();
  await prisma.session.deleteMany();
  await prisma.interview.deleteMany();
  await prisma.application.deleteMany();
  await prisma.company.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
