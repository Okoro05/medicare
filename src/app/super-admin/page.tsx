"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Data = {
  users: { role: string; total: number }[];
  appointments: { status: string; total: number }[];
  departments: number;
  doctors: { total: number; active: number };
  recentAudit: { id: string; action: string; entity_type: string; created_at: string }[];
  rateLimitKeys: number;
  generatedAt: string;
};

export default function SuperAdminDashboard() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/super-admin/overview", { cache: "no-store" })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error(payload.error || "Platform overview could not be loaded.");
        if (active) setData(payload.data);
      })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : "Platform overview could not be loaded."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const totalUsers = data?.users.reduce((total, item) => total + item.total, 0) ?? 0;
  const totalAppointments = data?.appointments.reduce((total, item) => total + item.total, 0) ?? 0;

  if (loading) return <div className="mc-platform-loading" role="status">Loading platform metrics…</div>;
  if (error || !data) return <div className="mc-platform-error" role="alert">{error || "Platform metrics are unavailable."}</div>;

  return <div className="mc-platform-dashboard">
    <section className="mc-platform-heading"><div><span>PLATFORM GOVERNANCE</span><h1>Platform overview</h1><p>Aggregate operational visibility across MediCare. Patient-level records are not available in this workspace.</p></div><span className="mc-platform-badge">Super Admin</span></section>
    <section className="mc-platform-stats">
      {[
        ["Registered accounts",totalUsers,"Across all account roles"],
        ["Appointments",totalAppointments,"Aggregate appointment records"],
        ["Active doctors",data.doctors.active,"Of "+data.doctors.total+" doctor profiles"],
        ["Departments",data.departments,"Active directory departments"],
        ["Rate-limit identities",data.rateLimitKeys,"Security control records"]
      ].map(([label,value,note])=><article key={String(label)}><span>{label}</span><strong>{Number(value).toLocaleString()}</strong><small>{note}</small></article>)}
    </section>
    <section className="mc-platform-grid">
      <article className="mc-platform-panel"><div className="mc-platform-panel-head"><div><h2>Accounts by role</h2><p>Aggregated account counts only.</p></div></div>{data.users.map(item=><div className="mc-platform-row" key={item.role}><span>{item.role.replaceAll("_"," ")}</span><strong>{item.total.toLocaleString()}</strong></div>)}</article>
      <article className="mc-platform-panel"><div className="mc-platform-panel-head"><div><h2>Appointments by status</h2><p>Platform-wide totals without patient details.</p></div></div>{data.appointments.map(item=><div className="mc-platform-row" key={item.status}><span>{item.status.replaceAll("_"," ")}</span><strong>{item.total.toLocaleString()}</strong></div>)}</article>
    </section>
    <article className="mc-platform-panel mc-platform-audit"><div className="mc-platform-panel-head"><div><h2>Recent platform audit activity</h2><p>Recorded platform-level actions.</p></div><Link href="/super-admin/administrators">Manage administrators →</Link></div>
      {data.recentAudit.length ? data.recentAudit.map(item=><div className="mc-platform-audit-row" key={item.id}><span><b>{item.action.replaceAll("_"," ")}</b><small>{item.entity_type.replaceAll("_"," ")}</small></span><time>{new Date(item.created_at).toLocaleString()}</time></div>) : <p className="mc-platform-empty">No platform audit activity is available.</p>}
    </article>
    <p className="mc-platform-footnote">Snapshot generated {new Date(data.generatedAt).toLocaleString()}. These metrics are operational summaries, not a live monitoring alert feed.</p>
  </div>;
}
