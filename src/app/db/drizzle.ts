import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import * as schema from '@/db/schema';

type DrizzleDb = ReturnType<typeof drizzle<typeof schema>>;

declare global {
	var __drizzlePool: Pool | undefined;
	var __drizzleDb: DrizzleDb | undefined;
}

export function getDb(): DrizzleDb {
	if (globalThis.__drizzleDb) return globalThis.__drizzleDb;

	const databaseUrl = process.env.DATABASE_URL;
	if (!databaseUrl) {
		throw new Error('DATABASE_URL environment variable is not set');
	}

	const pool = globalThis.__drizzlePool ?? new Pool({ connectionString: databaseUrl });
	globalThis.__drizzlePool = pool;
	globalThis.__drizzleDb = drizzle(pool, { schema });

	return globalThis.__drizzleDb;
}
