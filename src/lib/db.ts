import { Pool } from "pg";

const globalForPg = globalThis as unknown as { medicarePool?: Pool };

function createPool() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not configured.");
  return new Pool({
    connectionString,
    max: 3,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 8_000,
    ssl: { rejectUnauthorized: true },
    allowExitOnIdle: true
  });
}

export const db = globalForPg.medicarePool ?? createPool();
if (process.env.NODE_ENV !== "production") globalForPg.medicarePool = db;

export async function query<T = Record<string, unknown>>(text: string, values: unknown[] = []): Promise<{ rows: T[]; rowCount: number | null }> {
  const result = await db.query(text, values);
  return result as unknown as { rows: T[]; rowCount: number | null };
}