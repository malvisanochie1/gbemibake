import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';

import { env, isProduction } from '../config/env.js';
import * as schema from './schema.js';

/**
 * A small pool: each serverless instance handles few concurrent requests,
 * and Neon's pooled connection string does the heavy lifting.
 */
export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 8_000,
  statement_timeout: 10_000,
  ssl: isProduction ? { rejectUnauthorized: true } : undefined,
});

export const db = drizzle(pool, { schema });

export type Database = typeof db;
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
