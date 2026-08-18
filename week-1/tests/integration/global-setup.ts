import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const TEST_DATABASE_URL = 'file:./prisma/test.db';

/**
 * Runs once before the integration suite:
 * wipe prisma/test.db and apply migrations so schema matches production.
 */
export default function globalSetup(): void {
  process.env.DATABASE_URL = TEST_DATABASE_URL;

  const dbPath = path.resolve(process.cwd(), 'prisma', 'test.db');
  for (const suffix of ['', '-journal', '-wal', '-shm']) {
    const filePath = `${dbPath}${suffix}`;
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  execSync('npx prisma migrate deploy', {
    stdio: 'inherit',
    env: {
      ...process.env,
      DATABASE_URL: TEST_DATABASE_URL,
    },
  });
}
