"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

type Appointment = { id:string; bookingReference:string; date:string; time:string; status:string; doctorName:string; specialization:string; department:string };
type Notice = { id:string; title:string; body:string; readAt:string|null; createdAt:string };
type Patient = { fullName:string } | null;

const dateLabel = (value:string) => new Intl.DateTimeFormat("en-NG",{weekday:"short",day:"numeric",month:"short"}).format(new Date(value.slice(0,10)+"T12:00:00"));
const timeLabel = (value:string) => {
  const [h,m] = value.slice(0,5).split(":").map(Number);
  if (!Number.isFinite(h)||!Number.isFinite(m)) return value;
  const d = new Date(); d.setHours(h,m,0,0);
  return new Intl.DateTimeFormat("en-NG",{hour:"numeric",minute:"2-digit"}).format(d);
};

export default function PatientDashboard() {
  const router = useRouter();
  const [patient,setPatient] = useState<Patient>(null);
  const [appointments,setAppointments] = useState<Appointment[]>([]);
  const [notifications,setNotifications] = useState<Notice[]>([]);
  const [unread,setUnread] = useState(0);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const [pr,ar,nr] = await Promise.all([
        fetch("/api/auth/me",{cache:"no-store"}),
        fetch("/api/appointments",{cache:"no-store"}),
        fetch("/api/notifications",{cache:"no-store"})
      ]);
      if (pr.status===401 || ar.status===401) { router.replace("/login?next=/patient"); return; }
      const [p,a,n] = await Promise.all([pr.json(),ar.json(),nr.json()]);
      if (!pr.ok || p.data?.role!=="patient") { router.replace("/login?next=/patient"); return; }
      if (!ar.ok || !a.success) throw new Error("Your appointment summary could not be loaded. Please try again.");
      setPatient(p.data); setAppointments(a.data??[]);
      if (nr.ok && n.success) { setNotifications(n.data?.items??[]); setUnread(n.data?.unreadCount??0); }
      else { setNotifications([]); setUnread(0); }
    } catch (e) { setError(e instanceof Error?e.message:"We could not load your dashboard."); }
    finally { setLoading(false); }
  },[router]);

  useEffect(()=>{ void load(); },[load]);
  const today = new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Lagos"}).format(new Date());
  const upcoming = useMemo(()=>appointments
    .filter(a=>["pending","confirmed","checked_in"].includes(a.status)&&a.date.slice(0,10)>=today)
    .sort((a,b)=>(a.date.slice(0,10)+a.time).localeCompare(b.date.slice(0,10)+b.time)),[appointments,today]);
  const next = upcoming[0];
  const firstName = patient?.fullName?.trim().split(/\s+/)[0];

  return <main className="mx-auto w-full max-w-7xl space-y-6">
    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <div><p className="text-xs font-bold uppercase tracking-[.16em] text-accent-700">Patient workspace</p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">Hello{firstName?`, ${firstName}`:""}</h1>
        <p className="mt-2 text-sm text-ink-600">Here is what is coming up.</p></div>
      <Link href="/book" className="btn btn-primary self-start sm:self-auto">＋ Book an appointment</Link>
    </header>

    {error&&<div role="alert" className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 sm:flex-row sm:items-center sm:justify-between"><span>{error}</span><button onClick={()=>void load()} className="font-semibold underline">Try again</button></div>}

    {loading?<div role="status" aria-label="Loading dashboard" className="space-y-4"><div className="surface h-44 animate-pulse bg-slate-100"/><div className="grid gap-4 lg:grid-cols-2"><div className="surface h-56 animate-pulse bg-slate-100"/><div className="surface h-56 animate-pulse bg-slate-100"/></div><span className="sr-only">Loading appointments and notifications…</span></div>:<>
      <section aria-labelledby="next-appointment-title" className="surface overflow-hidden border-l-[5px] border-l-accent-700 p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm font-medium text-ink-600">Your next appointment</p>
          {next?<><h2 id="next-appointment-title" className="mt-2 text-2xl font-bold tracking-tight text-ink-900">{dateLabel(next.date)} · {timeLabel(next.time)}</h2>
            <p className="mt-2 text-sm leading-6 text-ink-600">{next.doctorName} · {next.specialization} · {next.department}</p>
            <div className="mt-4 flex flex-wrap items-center gap-2"><span className="rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold capitalize text-sky-800">{next.status.replaceAll("_"," ")}</span><span className="text-xs text-ink-500">Ref: {next.bookingReference}</span></div></>
          :<><h2 id="next-appointment-title" className="mt-2 text-xl font-semibold text-ink-900">No upcoming appointments</h2><p className="mt-2 max-w-xl text-sm leading-6 text-ink-600">Book a visit with a doctor to see your appointment details and status here.</p></>}
        </div><span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-accent-50 text-2xl text-accent-700">▦</span></div>
        <div className="mt-5 flex flex-wrap gap-2">{next?<Link href="/appointments" className="btn btn-secondary btn-sm">View appointment</Link>:<Link href="/book" className="btn btn-primary btn-sm">Book an appointment</Link>}<Link href="/appointments" className="btn btn-quiet btn-sm">Appointment history</Link></div>
      </section>

      <div className="grid gap-5 xl:grid-cols-2">
        <section className="surface p-5 sm:p-6" aria-labelledby="quick-actions-title"><h2 id="quick-actions-title" className="text-lg font-semibold text-ink-900">Quick actions</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              {href:"/book",icon:"⌕",title:"Find a doctor",desc:"Browse specialists and available times."},
              {href:"/book",icon:"＋",title:"Book a visit",desc:"Start a new appointment request."},
              {href:"/appointments",icon:"▤",title:"My appointments",desc:"Review or manage eligible visits."},
              {href:"/notifications",icon:"◉",title:"Get updates",desc:"Read messages and care notifications."}
            ].map(item=><Link key={item.title} href={item.href} className="group flex min-h-24 items-center gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-accent-500 hover:bg-accent-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-700">
              <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-50 text-lg text-accent-700">{item.icon}</span>
              <span className="min-w-0 flex-1"><strong className="block text-sm text-ink-900">{item.title}</strong><span className="mt-1 block text-xs leading-5 text-ink-500">{item.desc}</span></span><span aria-hidden="true" className="text-ink-400 transition group-hover:translate-x-1">→</span>
            </Link>)}
          </div>
        </section>

        <section className="surface p-5 sm:p-6" aria-labelledby="recent-notifications-title">
          <div className="flex items-center justify-between gap-3"><div><h2 id="recent-notifications-title" className="text-lg font-semibold text-ink-900">Recent notifications</h2><p className="mt-1 text-xs text-ink-500">{unread? `${unread} unread update${unread===1?"":"s"}`:"Your latest care updates"}</p></div><Link href="/notifications" className="text-sm font-semibold text-accent-700 hover:underline">View all</Link></div>
          {notifications.length?<ul className="mt-4 divide-y divide-slate-100">{notifications.slice(0,4).map(n=><li key={n.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
            <span aria-hidden="true" className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${n.readAt?"bg-slate-200":"bg-accent-600"}`}/>
            <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-ink-800">{n.title}</p>{n.body&&<p className="mt-1 line-clamp-2 text-xs leading-5 text-ink-500">{n.body}</p>}</div>
            <time className="shrink-0 text-xs text-ink-400" dateTime={n.createdAt}>{new Intl.DateTimeFormat("en-NG",{day:"numeric",month:"short"}).format(new Date(n.createdAt))}</time>
          </li>)}</ul>:<div className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center"><p className="text-sm font-medium text-ink-700">No recent notifications</p><p className="mt-1 text-xs text-ink-500">Updates from your care team will appear here.</p></div>}
        </section>
      </div>
    </>}
    <p className="text-xs leading-5 text-ink-500">MediCare is not an emergency service. For urgent medical help, visit an emergency department.</p>
  </main>;
}
