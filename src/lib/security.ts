import { createHash, createHmac, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { db, query } from "@/lib/db";

export const SESSION_COOKIE = "medicare_session";
const SESSION_DAYS = 7;

export type UserRole = "patient" | "doctor" | "receptionist" | "admin" | "super_admin";
export interface SessionUser {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: UserRole;
  doctorId: string | null;
}

export function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await query(
    "INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1,$2,$3)",
    [userId, hashToken(token), expiresAt]
  );
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    expires: expiresAt
  });
}

export async function clearSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await query("UPDATE sessions SET revoked_at=now() WHERE token_hash=$1 AND revoked_at IS NULL", [hashToken(token)]);
  jar.set(SESSION_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 });
}

export async function currentUser(): Promise<SessionUser | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const { rows } = await query<SessionUser>(
    `SELECT u.id, u.full_name AS "fullName", u.email, u.phone, u.role,
            d.id AS "doctorId"
     FROM sessions s
     JOIN users u ON u.id=s.user_id
     LEFT JOIN doctors d ON d.user_id=u.id
     WHERE s.token_hash=$1 AND s.revoked_at IS NULL AND s.expires_at>now() AND u.is_active=true
     LIMIT 1`,
    [hashToken(token)]
  );
  return rows[0] ?? null;
}

export async function requireUser() {
  const user = await currentUser();
  if (!user) return { user: null, response: Response.json({ success: false, error: "UNAUTHENTICATED" }, { status: 401 }) };
  return { user, response: null };
}

export function isStaff(role: UserRole) {
  return role === "doctor" || role === "receptionist" || role === "admin";
}

export function isAdmin(role: UserRole) {
  return role === "admin";
}

export function isSuperAdmin(role: UserRole) {
  return role === "super_admin";
}

export async function assertSameOrigin() {
  const requestHeaders = await headers();
  const origin = requestHeaders.get("origin");
  const host = requestHeaders.get("host");
  if (!origin || !host) return process.env.NODE_ENV !== "production";
  try {
    const forwardedProtocol = requestHeaders.get("x-forwarded-proto")?.split(",")[0]?.trim();
    const expectedProtocol = forwardedProtocol || (process.env.NODE_ENV === "production" ? "https" : "http");
    return new URL(origin).origin === expectedProtocol + "://" + host;
  } catch {
    return false;
  }
}

let lastSecurityCleanupAt = 0;
const SECURITY_CLEANUP_INTERVAL_MS = 60 * 60 * 1000;

async function cleanupExpiredSecurityRows() {
  const now = Date.now();
  if (now - lastSecurityCleanupAt < SECURITY_CLEANUP_INTERVAL_MS) return;
  lastSecurityCleanupAt = now;
  try {
    await query("DELETE FROM rate_limits WHERE window_started_at < now() - interval '24 hours'");
    await query("DELETE FROM sessions WHERE expires_at < now() - interval '30 days' OR revoked_at < now() - interval '30 days'");
  } catch (error) {
    console.warn("[security_cleanup_failed]", error instanceof Error ? error.message : "Unknown error");
  }
}

export async function enforceRateLimit(key: string, limit: number, seconds: number) {
  void cleanupExpiredSecurityRows();
  // Persist only a one-way identifier. Rate-limit keys contain client IPs and,
  // for account-scoped limits, derived account identifiers.
  const hashSecret = process.env.RATE_LIMIT_HASH_SECRET || process.env.DATABASE_URL;
  if (!hashSecret) throw new Error("A stable rate-limit hashing secret is required.");
  const rateKey = createHmac("sha256", hashSecret).update(key).digest("hex");
  const { rows } = await query<{ count: number }>(
    `INSERT INTO rate_limits (rate_key, window_started_at, request_count)
     VALUES ($1, now(), 1)
     ON CONFLICT (rate_key) DO UPDATE SET
       request_count = CASE WHEN rate_limits.window_started_at < now() - ($2 * interval '1 second') THEN 1 ELSE rate_limits.request_count + 1 END,
       window_started_at = CASE WHEN rate_limits.window_started_at < now() - ($2 * interval '1 second') THEN now() ELSE rate_limits.window_started_at END
     RETURNING request_count AS count`,
    [rateKey, seconds]
  );
  return Number(rows[0]?.count ?? 0) <= limit;
}

export async function audit(userId: string | null, action: string, entityType: string, entityId: string | null, metadata: Record<string, unknown> = {}) {
  await query(
    "INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, metadata) VALUES ($1,$2,$3,$4,$5::jsonb)",
    [userId, action, entityType, entityId, JSON.stringify(metadata)]
  );
}

export async function clientIp() {
  const requestHeaders = await headers();
  return (requestHeaders.get("x-real-ip") ?? requestHeaders.get("x-forwarded-for") ?? "unknown").split(",")[0].trim().slice(0, 100);
}