import { Pool } from "pg";

const globalForPg = globalThis as unknown as { medicarePool?: Pool };

function createPool() {
  const configuredUrl = process.env.DATABASE_URL;
  if (!configuredUrl) throw new Error("DATABASE_URL is not configured.");
  const databaseUrl = new URL(configuredUrl);
  const sslMode = databaseUrl.searchParams.get("sslmode")?.toLowerCase();
  if (sslMode && ["prefer", "require", "verify-ca"].includes(sslMode)) {
    databaseUrl.searchParams.set("sslmode", "verify-full");
  }
  return new Pool({
    connectionString: databaseUrl.toString(),
    max: 3,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 8_000,
    ssl: { rejectUnauthorized: true },
    allowExitOnIdle: true
  });
}

export const db = globalForPg.medicarePool ?? createPool();
if (process.env.NODE_ENV !== "production") globalForPg.medicarePool = db;

export async function query<T = any>(text: string, values: unknown[] = []): Promise<{ rows: T[]; rowCount: number | null }> {
  const result = await db.query(text, values);
  return result as unknown as { rows: T[]; rowCount: number | null };
}