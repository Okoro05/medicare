import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import { clientIp, enforceRateLimit } from "@/lib/security";
export async function GET() {
  const ip = await clientIp();
  if (!await enforceRateLimit("public:departments:" + ip, 120, 60)) return NextResponse.json({ success: false, error: "RATE_LIMITED" }, { status: 429, headers: { "Retry-After": "60" } });
  const { rows } = await query("SELECT id,name,slug,description,icon FROM departments WHERE is_active=true ORDER BY name");
  return NextResponse.json({ success: true, data: rows }, { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=900" } });
}
