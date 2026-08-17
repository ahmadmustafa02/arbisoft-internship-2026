import { prisma } from '@/lib/prisma';
import { AppError } from '@/lib/api/errors';

/** Seeded demo user email — used until Week 3 auth. */
export const SEED_USER_EMAIL = 'intern@arbisoft.com';

export async function getSeedUserId(): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { email: SEED_USER_EMAIL },
  });

  if (!user) {
    throw new AppError(
      `Seed user (${SEED_USER_EMAIL}) not found. Run: npm run db:seed`,
      500,
    );
  }

  return user.id;
}
