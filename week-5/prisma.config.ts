import 'dotenv/config';
import { defineConfig } from 'prisma/config';

/**
 * Datasource points at Week 1's SQLite file (shared Applications data).
 * Override with DATABASE_URL in .env — do not create a separate Week 5 DB.
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url:
      process.env['DATABASE_URL'] ??
      'file:../week-1/prisma/dev.db',
  },
});
