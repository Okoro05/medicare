import { NextResponse } from "next/server";
import { currentUser, isAdmin } from "@/lib/security";
import { db, query } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await currentUser();
  if (!user || !isAdmin(user.role)) {
    return NextResponse.json({ success: false, error: "FORBIDDEN" }, { status: user ? 403 : 401 });
  }

  const checkedAt = new Date().toISOString();
  const startedAt = performance.now();
  try {
    await query("SELECT 1");
    const latencyMs = Math.round((performance.now() - startedAt) * 100) / 100;
    const pool = db as typeof db & { totalCount: number; idleCount: number; waitingCount: number; options: { max?: number } };
    const waiting = pool.waitingCount;
    return NextResponse.json({
      success: true,
      data: {
        status: waiting > 0 ? "degraded" : "healthy",
        checkedAt,
        database: { status: "connected", latencyMs },
        connections: { total: pool.totalCount, idle: pool.idleCount, waiting, maximum: pool.options.max ?? 3 },
        runtime: { node: process.version, uptimeSeconds: Math.floor(process.uptime()) },
      },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({
      success: false,
      data: { status: "unavailable", checkedAt, database: { status: "unavailable" } },
      error: "HEALTH_CHECK_FAILED",
    }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}