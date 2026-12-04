import { rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import EmbeddedPostgres from 'embedded-postgres';

// The system temp folder works even when tests run as a different user.
const DATA_DIR = path.join(os.tmpdir(), 'gbemibakes-test-postgres');
export const TEST_DATABASE_URL = 'postgres://test:test@localhost:54330/gbemibakes_test';

/** A throwaway real Postgres for the test run. */
export default async function setup() {
  await rm(DATA_DIR, { recursive: true, force: true });
  const database = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: 'test',
    password: 'test',
    port: 54330,
    persistent: false,
    onLog: () => {},
  });
  await database.initialise();
  await database.start();
  await database.createDatabase('gbemibakes_test');

  return async () => {
    await database.stop();
    await rm(DATA_DIR, { recursive: true, force: true });
  };
}
