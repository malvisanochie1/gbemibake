import os from 'node:os';
import path from 'node:path';

import EmbeddedPostgres from 'embedded-postgres';

/**
 * Runs a real Postgres on this machine for development, with no install:
 * npm run db:local, then use DATABASE_URL=postgres://gbemibakes:gbemibakes@localhost:54329/gbemibakes
 */
const DATA_DIR = path.join(os.homedir(), '.gbemibakes-postgres');

const database = new EmbeddedPostgres({
  databaseDir: DATA_DIR,
  user: 'gbemibakes',
  password: 'gbemibakes',
  port: 54329,
  persistent: true,
});

const isFirstRun = !(await import('node:fs')).existsSync(path.join(DATA_DIR, 'PG_VERSION'));
if (isFirstRun) await database.initialise();
await database.start();
if (isFirstRun) await database.createDatabase('gbemibakes');

console.info('Local Postgres is running on port 54329. Press Ctrl+C to stop.');

const stop = async () => {
  await database.stop();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
