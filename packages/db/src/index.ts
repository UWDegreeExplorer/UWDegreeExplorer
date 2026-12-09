import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
// Try multiple possible paths to .env
const envPaths = [
  path.resolve(__dirname, "../../../.env"),
  path.resolve(process.cwd(), ".env"),
  path.resolve(process.cwd(), "../../.env"),
  path.resolve(process.cwd(), "../../../.env"),
];

for (const envPath of envPaths) {
  dotenv.config({ path: envPath });
}

import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    `DATABASE_URL must be set. Attempted paths: ${envPaths.join(", ")}. CWD: ${process.cwd()}`,
  );
}

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Connections per API process. Keep (instances × max) below the server's
  // max_connections, leaving room for backups, migrations and psql.
  max: Number(process.env.DB_POOL_MAX) || 10,
  // Fail fast instead of queueing forever when the database is unreachable
  // or every connection is busy.
  connectionTimeoutMillis: 5_000,
  idleTimeoutMillis: 30_000,
  // A runaway query is cancelled by Postgres rather than holding a connection.
  statement_timeout: Number(process.env.DB_STATEMENT_TIMEOUT_MS) || 15_000,
});

// An idle client losing its connection (e.g. a database restart or
// failover) must not crash the process; the pool replaces the client.
pool.on("error", (err) => {
  console.error("Idle database client error:", err.message);
});
export const db = drizzle(pool, { schema });

export * from "./schema";
