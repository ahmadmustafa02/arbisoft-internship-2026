import 'dotenv/config';

import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const databaseUrl = process.env.DATABASE_URL ?? 'file:./prisma/dev.db';

const adapter = new PrismaBetterSqlite3({ url: databaseUrl });
const prisma = new PrismaClient({ adapter });

/** Demo credentials for local testing only — not production secrets. */
export const SEED_USER = {
  email: 'user@arbisoft.com',
  name: 'Demo User',
  password: 'UserPass123!',
  role: Role.USER,
} as const;

export const SEED_ADMIN = {
  email: 'admin@arbisoft.com',
  name: 'Demo Admin',
  password: 'AdminPass123!',
  role: Role.ADMIN,
} as const;

async function main(): Promise<void> {
  await prisma.interview.deleteMany();
  await prisma.application.deleteMany();
  await prisma.company.deleteMany();
  await prisma.user.deleteMany();

  const [userPasswordHash, adminPasswordHash] = await Promise.all([
    bcrypt.hash(SEED_USER.password, 10),
    bcrypt.hash(SEED_ADMIN.password, 10),
  ]);

  const user = await prisma.user.create({
    data: {
      email: SEED_USER.email,
      name: SEED_USER.name,
      passwordHash: userPasswordHash,
      role: SEED_USER.role,
    },
  });

  const admin = await prisma.user.create({
    data: {
      email: SEED_ADMIN.email,
      name: SEED_ADMIN.name,
      passwordHash: adminPasswordHash,
      role: SEED_ADMIN.role,
    },
  });

  const [acme, byteWorks, cloudNine, dataPeak, nebula] =
    await prisma.$transaction([
      prisma.company.create({
        data: { name: 'Acme Corp', website: 'https://acme.example' },
      }),
      prisma.company.create({
        data: { name: 'ByteWorks', website: 'https://byteworks.example' },
      }),
      prisma.company.create({
        data: { name: 'CloudNine', website: 'https://cloudnine.example' },
      }),
      prisma.company.create({
        data: { name: 'DataPeak' },
      }),
      prisma.company.create({
        data: { name: 'Nebula Labs', website: 'https://nebula.example' },
      }),
    ]);

  const applied = await prisma.application.create({
    data: {
      companyId: acme.id,
      role: 'Frontend Engineer',
      status: 'APPLIED',
      appliedDate: new Date('2026-08-01'),
      notes: 'Referred by a friend.',
      userId: user.id,
    },
  });

  const interviewing = await prisma.application.create({
    data: {
      companyId: byteWorks.id,
      role: 'Full-Stack Developer',
      status: 'INTERVIEWING',
      appliedDate: new Date('2026-07-15'),
      notes: 'Strong culture fit so far.',
      userId: user.id,
    },
  });

  await prisma.application.create({
    data: {
      companyId: cloudNine.id,
      role: 'React Engineer',
      status: 'OFFER',
      appliedDate: new Date('2026-06-20'),
      notes: 'Offer received — negotiating.',
      userId: user.id,
    },
  });

  await prisma.application.create({
    data: {
      companyId: dataPeak.id,
      role: 'Software Engineer',
      status: 'REJECTED',
      appliedDate: new Date('2026-05-10'),
      notes: 'Moved forward with another candidate.',
      userId: user.id,
    },
  });

  await prisma.application.create({
    data: {
      companyId: nebula.id,
      role: 'TypeScript Engineer',
      status: 'APPLIED',
      appliedDate: new Date('2026-08-10'),
      userId: user.id,
    },
  });

  // One admin-owned application so ?all=true visibly includes another user.
  await prisma.application.create({
    data: {
      companyId: acme.id,
      role: 'Platform Engineer',
      status: 'APPLIED',
      appliedDate: new Date('2026-08-05'),
      notes: 'Admin sample application.',
      userId: admin.id,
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
    users: [
      { email: user.email, role: user.role },
      { email: admin.email, role: admin.role },
    ],
    companies: 5,
    applications: 6,
    interviews: 3,
    demoPasswords: {
      [SEED_USER.email]: SEED_USER.password,
      [SEED_ADMIN.email]: SEED_ADMIN.password,
    },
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
