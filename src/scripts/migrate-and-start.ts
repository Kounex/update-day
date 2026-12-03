// This script applies Prisma migrations
// and then starts the bot.
import dotenv from 'dotenv';
dotenv.config({ quiet: true });

import { execa, ExecaError } from 'execa';
import ora from 'ora';
import { DATA_DIR } from '../config.js';
import { startBot } from '../index.js';
import createDatabaseUrl from '../utils/create-database-url.js';
import logBanner from '../utils/log-banner.js';

process.env.DATABASE_URL ??= createDatabaseUrl(DATA_DIR);

(async () => {
  // Banner
  logBanner();

  const spinner = ora('Initializing database...').start();

  try {
    await execa('prisma', ['migrate', 'deploy'], {
      preferLocal: true,
    });
  } catch (error: unknown) {
    if ((error as ExecaError).stderr) {
      spinner.fail('Failed to apply database migrations:');
      console.error((error as ExecaError).stderr);
      process.exit(1);
    } else {
      throw error;
    }
  }

  spinner.succeed('Database initialized.');

  await startBot();
})().catch((error: unknown) => {
  // Without this, a bad DISCORD_TOKEN (or any other startup failure) surfaces as a
  // raw uncaught exception stack trace instead of a clear, actionable message.
  console.error('Failed to start the bot:');
  console.error(error);
  process.exit(1);
});
