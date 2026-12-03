import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { DATA_DIR } from '../config.js';
import { PrismaClient } from '../generated/prisma/client.js';
import createDatabaseUrl, {
  databaseFileFromUrl,
} from './create-database-url.js';

// DATABASE_URL may not be set yet when this module loads (migrate-and-start
// sets it after its imports), so fall back to the same default it uses.
const url = process.env.DATABASE_URL ?? createDatabaseUrl(DATA_DIR);

export const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({
    // The adapter opens everything after `file:` as the file name, query
    // string included - so hand it the bare path.
    url: databaseFileFromUrl(url),
    // Same as the old `socket_timeout=10`: wait up to 10 s for a lock.
    timeout: 10_000,
  }),
});
