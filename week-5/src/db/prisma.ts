import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { config } from 'dotenv';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '@prisma/client';

const week5Root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
);

config({ path: path.join(week5Root, '.env'), quiet: true });

/**
 * Resolve DATABASE_URL to an absolute file: URL when relative, so MCP server
 * and clients work regardless of process cwd.
 */
export function resolveDatabaseUrl(): string {
  const raw =
    process.env.DATABASE_URL?.trim() || 'file:../week-1/prisma/dev.db';

  if (!raw.startsWith('file:')) {
    return raw;
  }

  const withoutScheme = raw.slice('file:'.length);
  // Absolute Windows path: file:C:/... or file:/C:/...
  if (/^\/?[A-Za-z]:[\\/]/.test(withoutScheme) || withoutScheme.startsWith('//')) {
    return raw;
  }

  const relativeFsPath = withoutScheme.replace(/^\//, '');
  const absolute = path.resolve(week5Root, relativeFsPath);
  return `file:${absolute.replace(/\\/g, '/')}`;
}

const globalForPrisma = globalThis as unknown as {
  week5Prisma: PrismaClient | undefined;
};

function createPrismaClient(): PrismaClient {
  const url = resolveDatabaseUrl();
  const adapter = new PrismaBetterSqlite3({ url });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.week5Prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.week5Prisma = prisma;
}
