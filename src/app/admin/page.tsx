"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Overview = {
  today: number; pending: number; upcoming: number; completed: number;
  patients: number; doctors: number; departments: number;
  trend: { day: string; total: number }[];
  recent: { id: string; bookingReference: string; date: string; time: string; status: string; patientName: string; doctorName: string; department: string }[];
};

function Stat({ label, value, hint, icon, tone }: { label: string; value: number; hint: string; icon: string; tone: string }) {
  return <article className="mc-stat-card">
    <div className="mc-stat-top"><span>{label}</span><span className={"mc-stat-icon "+tone} aria-hidden="true">{icon}</span></div>
    <strong>{value.toLocaleString()}</strong><small>{hint}</small>
  </article>;
}

export default function AdminDashboard() {
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load() {
    setError("");
    setLoading(true);
    try {
      const response = await fetch("/api/admin/overview", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error("Clinic overview could not be loaded.");
      setData(payload.data);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Clinic overview could not be loaded.");
    } finally { setLoading(false); }
  }

  useEffect(() => { void load(); }, []);

  const maxTrend = useMemo(() => Math.max(1, ...(data?.trend ?? []).map(item => item.total)), [data]);
  const pendingItems = data?.recent.filter(item => item.status === "pending") ?? [];

  return <div className="mc-dashboard">
    <section className="mc-dashboard-heading">
      <div><span className="mc-kicker">Clinic operations</span><h1>Clinic overview</h1><p>A live summary of appointment activity and clinic directory records.</p></div>
      <div className="mc-dashboard-actions"><button type="button" className="btn btn-quiet" onClick={()=>void load()} disabled={loading}>↻ Refresh</button><Link href="/admin/appointments" className="btn btn-primary">Open appointment queue <span aria-hidden="true">→</span></Link></div>
    </section>

    {error && <div className="mc-dashboard-error" role="alert">{error}<button type="button" onClick={()=>void load()}>Try again</button></div>}
    {loading ? <div className="mc-dashboard-loading" role="status">Loading clinic data…</div> : data && <>
      <section className="mc-stats-grid">
        <Stat label="Today's appointments" value={data.today} hint="Scheduled for today" icon="▦" tone="blue"/>
        <Stat label="Awaiting confirmation" value={data.pending} hint="Requests requiring review" icon="◷" tone="amber"/>
        <Stat label="Upcoming confirmed" value={data.upcoming} hint="Future confirmed visits" icon="✓" tone="green"/>
        <Stat label="Completed visits" value={data.completed} hint="Appointments completed" icon="＋" tone="violet"/>
      </section>

      <section className="mc-dashboard-grid">
        <article className="mc-panel mc-activity-panel">
          <div className="mc-panel-heading"><div><h2>Appointment activity</h2><p>Bookings recorded over the last seven days.</p></div><span className="mc-panel-tag">Last 7 days</span></div>
          {data.trend.length ? <div className="mc-chart" role="img" aria-label={"Appointment counts for "+data.trend.map(x=>x.day+": "+x.total).join(", ")}>
            {data.trend.map(item=><div className="mc-chart-column" key={item.day}><strong>{item.total}</strong><div className="mc-chart-track"><i style={{height:Math.max(4,item.total/maxTrend*100)+"%"}}/></div><span>{new Date(item.day+"T12:00:00").toLocaleDateString("en",{weekday:"short"})}</span></div>)}
          </div> : <div className="mc-chart-empty">No appointment activity is available for this period.</div>}
        </article>
        <article className="mc-panel">
          <div className="mc-panel-heading"><div><h2>Clinic directory</h2><p>Current directory totals.</p></div></div>
          <div className="mc-directory-list">
            <Link href="/admin/patients"><span className="mc-directory-icon">♙</span><span>Patients<small>Registered patient accounts</small></span><strong>{data.patients.toLocaleString()}</strong></Link>
            <Link href="/admin/doctors"><span className="mc-directory-icon">✚</span><span>Doctors<small>Active doctor profiles</small></span><strong>{data.doctors.toLocaleString()}</strong></Link>
            <Link href="/admin/departments"><span className="mc-directory-icon">⌂</span><span>Departments<small>Active departments</small></span><strong>{data.departments.toLocaleString()}</strong></Link>
          </div>
        </article>
      </section>

      <section className="mc-dashboard-grid mc-dashboard-grid-bottom">
        <article className="mc-panel">
          <div className="mc-panel-heading"><div><h2>Recent appointments</h2><p>Latest appointments visible to your staff role.</p></div><Link href="/admin/appointments" className="mc-text-link">View all →</Link></div>
          {data.recent.length ? <div className="mc-recent-list">{data.recent.map(item=><div className="mc-recent-row" key={item.id}><div className="mc-recent-person"><span className="mc-person-avatar">{item.patientName.split(" ").map(part=>part[0]).slice(0,2).join("").toUpperCase()}</span><span><b>{item.patientName}</b><small>{item.bookingReference} · {item.doctorName}</small></span></div><div className="mc-recent-meta"><span>{new Date(item.date).toLocaleDateString()} · {String(item.time).slice(0,5)}</span><span className={"mc-status-pill "+item.status}>{item.status.replaceAll("_"," ")}</span></div></div>)}</div> : <div className="mc-chart-empty">No appointments have been recorded yet.</div>}
        </article>
        <article className="mc-panel">
          <div className="mc-panel-heading"><div><h2>Needs attention</h2><p>Items requiring follow-up.</p></div></div>
          <div className="mc-attention-list">
            <div><span className="mc-attention-icon amber">◷</span><span><b>{data.pending.toLocaleString()} pending requests</b><small>Review appointment requests awaiting confirmation.</small></span><Link href="/admin/appointments">Review</Link></div>
            <div><span className="mc-attention-icon blue">▤</span><span><b>Audit and activity</b><small>Review recorded staff and system actions.</small></span><Link href="/admin/audit">Open</Link></div>
            <div><span className="mc-attention-icon green">◉</span><span><b>System health</b><small>Check current application health indicators.</small></span><Link href="/admin/system-health">Check</Link></div>
          </div>
        </article>
      </section>
      <p className="mc-dashboard-footnote">Dashboard figures are operational summaries from MediCare records. Patient details are shown only within the staff role's existing access scope.</p>
    </>}
  </div>;
}
