// Prisma CLI configuration (migrate, generate). The app itself connects in
// src/utils/db.ts. Prisma 7 no longer reads .env by itself.
import dotenv from 'dotenv';
import { defineConfig } from 'prisma/config';

dotenv.config({ quiet: true });

export default defineConfig({
  schema: 'schema.prisma',
  migrations: {
    path: 'migrations',
  },
  datasource: {
    // Not env(): that throws when unset, and `prisma generate` (CI, image
    // build) needs no database. `migrate` gets DATABASE_URL from
    // migrate-and-start / run-with-database-url / the tests.
    url: process.env.DATABASE_URL ?? '',
  },
});
