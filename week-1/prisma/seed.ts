import 'dotenv/config';

import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '@prisma/client';

const databaseUrl = process.env.DATABASE_URL ?? 'file:./prisma/dev.db';

const adapter = new PrismaBetterSqlite3({ url: databaseUrl });
const prisma = new PrismaClient({ adapter });

/** Seed user — Week 2 APIs scope to this user until auth lands in Week 3. */
export const SEED_USER_EMAIL = 'intern@arbisoft.com';

async function main(): Promise<void> {
  await prisma.interview.deleteMany();
  await prisma.application.deleteMany();
  await prisma.user.deleteMany();

  const user = await prisma.user.create({
    data: {
      email: SEED_USER_EMAIL,
      name: 'Arbisoft Intern',
    },
  });

  const applied = await prisma.application.create({
    data: {
      company: 'Acme Corp',
      role: 'Frontend Engineer',
      status: 'APPLIED',
      appliedDate: new Date('2026-08-01'),
      notes: 'Referred by a friend.',
      userId: user.id,
    },
  });

  const interviewing = await prisma.application.create({
    data: {
      company: 'ByteWorks',
      role: 'Full-Stack Developer',
      status: 'INTERVIEWING',
      appliedDate: new Date('2026-07-15'),
      notes: 'Strong culture fit so far.',
      userId: user.id,
    },
  });

  await prisma.application.create({
    data: {
      company: 'CloudNine',
      role: 'React Engineer',
      status: 'OFFER',
      appliedDate: new Date('2026-06-20'),
      notes: 'Offer received — negotiating.',
      userId: user.id,
    },
  });

  await prisma.application.create({
    data: {
      company: 'DataPeak',
      role: 'Software Engineer',
      status: 'REJECTED',
      appliedDate: new Date('2026-05-10'),
      notes: 'Moved forward with another candidate.',
      userId: user.id,
    },
  });

  await prisma.application.create({
    data: {
      company: 'Nebula Labs',
      role: 'TypeScript Engineer',
      status: 'APPLIED',
      appliedDate: new Date('2026-08-10'),
      userId: user.id,
    },
  });

  await prisma.interview.createMany({
    data: [
      {
        applicationId: interviewing.id,
        round: 'Phone Screen',
        scheduledDate: new Date('2026-07-22T15:00:00.000Z'),
        notes: 'Recruiter screen — went well.',
      },
      {
        applicationId: interviewing.id,
        round: 'Technical',
        scheduledDate: new Date('2026-07-29T16:30:00.000Z'),
        notes: 'System design + coding.',
      },
      {
        applicationId: applied.id,
        round: 'Phone Screen',
        scheduledDate: new Date('2026-08-12T14:00:00.000Z'),
      },
    ],
  });

  console.log('Seed complete:', {
    user: user.email,
    applications: 5,
    interviews: 3,
  });
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
