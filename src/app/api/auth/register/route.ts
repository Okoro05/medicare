import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { query } from "@/lib/db";
import { assertSameOrigin, audit, clientIp, createSession, enforceRateLimit } from "@/lib/security";
import { PRIVACY_NOTICE_VERSION } from "@/lib/privacy";
const schema = z.object({ fullName: z.string().trim().min(2).max(160), email: z.string().trim().email().max(255), phone: z.string().trim().min(7).max(32).optional(), password: z.string().min(12).max(128), privacyConsent: z.literal(true) });
export async function POST(request: NextRequest) {
  if (!await assertSameOrigin()) return NextResponse.json({ success: false, error: "ORIGIN_NOT_ALLOWED" }, { status: 403 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ success: false, error: "INVALID_INPUT" }, { status: 400 });
  const ip = await clientIp();
  const email = parsed.data.email.toLowerCase();
  const emailKey = createHash("sha256").update(email).digest("hex");
  const ipAllowed = await enforceRateLimit("register:ip:" + ip, 60, 3600);
  const emailAllowed = await enforceRateLimit("register:email:" + emailKey, 3, 3600);
  if (!ipAllowed || !emailAllowed) return NextResponse.json({ success: false, error: "RATE_LIMITED" }, { status: 429, headers: { "Retry-After": "3600" } });
  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  try {
    const { rows } = await query<{ id: string }>("INSERT INTO users(full_name,email,phone,password_hash,role,privacy_notice_version,privacy_consent_at) VALUES($1,$2,$3,$4,'patient',$5,now()) RETURNING id", [parsed.data.fullName, email, parsed.data.phone ?? null, passwordHash, PRIVACY_NOTICE_VERSION]);
    await createSession(rows[0].id);
    await audit(rows[0].id, "PATIENT_REGISTERED", "user", rows[0].id, { privacyNoticeVersion: PRIVACY_NOTICE_VERSION, consentRecorded: true });
    return NextResponse.json({ success: true, data: { id: rows[0].id } }, { status: 201 });
  } catch (error) {
    if ((error as { code?: string }).code === "23505") return NextResponse.json({ success: false, error: "EMAIL_ALREADY_REGISTERED" }, { status: 409 });
    return NextResponse.json({ success: false, error: "REGISTRATION_FAILED" }, { status: 500 });
  }
}
