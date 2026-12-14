import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = randomUUID();
  try {
    await query("SELECT 1");
    return NextResponse.json(
      { success: true, data: { status: "ready", database: "connected" } },
      { status: 200, headers: { "Cache-Control": "no-store", "X-Request-Id": requestId } }
    );
  } catch (error) {
    console.error("[health_check_failed]", JSON.stringify({ requestId, message: error instanceof Error ? error.message : "Unknown error" }));
    return NextResponse.json(
      { success: false, error: "NOT_READY" },
      { status: 503, headers: { "Cache-Control": "no-store", "X-Request-Id": requestId } }
    );
  }
}
