import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json(
    { success: true, data: { status: "ok" } },
    { headers: { "Cache-Control": "no-store", "X-Request-Id": randomUUID() } }
  );
}