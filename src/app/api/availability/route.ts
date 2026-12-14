import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { listAvailableSlots } from "@/lib/appointments";
import { clientIp, enforceRateLimit } from "@/lib/security";
const schema = z.object({ doctorId: z.string().uuid(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v => { const d = new Date(v + "T00:00:00.000Z"); return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v; }) });
export async function GET(request: NextRequest) {
  const ip = await clientIp();
  if (!await enforceRateLimit("public:availability:" + ip, 60, 60)) return NextResponse.json({ success: false, error: "RATE_LIMITED" }, { status: 429, headers: { "Retry-After": "60" } });
  const parsed = schema.safeParse({ doctorId: request.nextUrl.searchParams.get("doctorId"), date: request.nextUrl.searchParams.get("date") });
  if (!parsed.success) return NextResponse.json({ success: false, error: "INVALID_INPUT" }, { status: 400 });
  if (parsed.data.date < new Date().toISOString().slice(0, 10)) return NextResponse.json({ success: true, data: [] });
  const data = await listAvailableSlots(parsed.data.doctorId, parsed.data.date);
  return NextResponse.json({ success: true, data }, { headers: { "Cache-Control": "private, max-age=15, stale-while-revalidate=30" } });
}
