"use client";
import { useCallback, useEffect, useState } from "react";
type Health = { status: string; checkedAt: string; database: { status: string; latencyMs?: number }; connections: { total: number; idle: number; waiting: number; maximum: number }; runtime: { node: string; uptimeSeconds: number } };
function Metric({ label, value, detail }: { label: string; value: string | number; detail: string }) {
  return <article className="surface p-5"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-2xl font-semibold text-support">{value}</p><p className="mt-1 text-xs text-slate-400">{detail}</p></article>;
}
export default function SystemHealthPage() {
  const [data, setData] = useState<Health | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setError("");
    try {
      const response = await fetch("/api/admin/health", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error("Health information is temporarily unavailable.");
      setData(payload.data);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Health information is temporarily unavailable."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); const timer = window.setInterval(() => void load(), 30000); return () => window.clearInterval(timer); }, [load]);
  return <>
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[.2em] text-brand-700">Platform operations</p><h1 className="mt-2 text-3xl font-semibold text-support">System health</h1><p className="mt-2 text-sm text-slate-500">Database connectivity and application connection pressure.</p></div><button onClick={() => { setLoading(true); void load(); }} className="btn btn-quiet">↻ Refresh</button></div>
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
    {loading && !data ? <p className="mt-8 text-sm text-slate-500">Checking system health…</p> : data && <>
      <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric label="Overall status" value={data.status === "healthy" ? "Healthy" : "Degraded"} detail={"Checked " + new Date(data.checkedAt).toLocaleTimeString()} />
        <Metric label="Database" value={data.database.status} detail={data.database.latencyMs === undefined ? "Connection unavailable" : data.database.latencyMs + " ms query round-trip"} />
        <Metric label="Active connections" value={data.connections.total - data.connections.idle} detail={data.connections.total + " total / " + data.connections.maximum + " maximum"} />
        <Metric label="Waiting requests" value={data.connections.waiting} detail="Requests waiting for a database connection" />
      </section>
      <section className="surface mt-5 p-5"><h2 className="font-semibold text-support">Runtime details</h2><div className="mt-4 grid gap-4 sm:grid-cols-3"><div><p className="text-xs text-slate-500">Node.js</p><p className="mt-1 text-sm font-medium">{data.runtime.node}</p></div><div><p className="text-xs text-slate-500">Process uptime</p><p className="mt-1 text-sm font-medium">{Math.floor(data.runtime.uptimeSeconds / 3600)}h {Math.floor((data.runtime.uptimeSeconds % 3600) / 60)}m</p></div><div><p className="text-xs text-slate-500">Idle connections</p><p className="mt-1 text-sm font-medium">{data.connections.idle}</p></div></div><p className="mt-4 text-xs leading-5 text-slate-400">This view reports the current serverless runtime instance. It is not a substitute for Vercel-wide traffic, database capacity or external uptime monitoring.</p></section>
    </>}
  </>;
}