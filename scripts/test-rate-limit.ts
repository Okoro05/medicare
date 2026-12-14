import { createHmac, randomUUID } from "node:crypto";
import { query } from "../src/lib/db";
import { enforceRateLimit } from "../src/lib/security";

async function main() {
  const rawKey = "ci-rate-limit:" + randomUUID();
  const hashSecret = process.env.RATE_LIMIT_HASH_SECRET || process.env.DATABASE_URL;
  if (!hashSecret) throw new Error("A stable rate-limit hashing secret is required.");
  const storedKey = createHmac("sha256", hashSecret).update(rawKey).digest("hex");
  try {
    const first = await enforceRateLimit(rawKey, 2, 60);
    const second = await enforceRateLimit(rawKey, 2, 60);
    const third = await enforceRateLimit(rawKey, 2, 60);
    if (!first || !second || third) throw new Error("Rate limiter did not enforce the configured window.");
    const stored = await query<{ rate_key: string }>("SELECT rate_key FROM rate_limits WHERE rate_key=$1", [storedKey]);
    if (stored.rows[0]?.rate_key !== storedKey || stored.rows[0]?.rate_key === rawKey) {
      throw new Error("Rate limiter did not persist a one-way identifier hash.");
    }
    console.log("Rate-limit threshold and hashed-key checks passed.");
  } finally {
    await query("DELETE FROM rate_limits WHERE rate_key=$1", [storedKey]);
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });