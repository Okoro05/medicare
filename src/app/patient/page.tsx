"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type Appointment = {
  id: string;
  bookingReference: string;
  date: string;
  time: string;
  status: string;
  doctorName: string;
  specialization: string;
  department: string;
};
type Patient = { fullName: string } | null;

function dateOnly(value: string) {
  return new Date(value.slice(0, 10) + "T00:00:00");
}
function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-NG", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(dateOnly(value));
}
function Metric({ label, value, note }: { label: string; value: number; note: string }) {
  return <article className="surface p-5"><p className="text-sm text-slate-500">{label}</p><p className="mt-3 text-3xl font-semibold text-[#103b3b]">{value.toLocaleString()}</p><p className="mt-1 text-xs text-slate-400">{note}</p></article>;
}

export default function PatientDashboard() {
  const [patient, setPatient] = useState<Patient>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/auth/me", { cache: "no-store" }).then(async response => {
        const payload = await response.json();
        if (!response.ok || payload.data?.role !== "patient") throw new Error("Please sign in with your patient account.");
        return payload.data as Patient;
      }),
      fetch("/api/appointments", { cache: "no-store" }).then(async response => {
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error("Your appointment summary could not be loaded.");
        return payload.data as Appointment[];
      })
    ]).then(([profile, items]) => {
      if (active) {
        setPatient(profile);
        setAppointments(items ?? []);
      }
    }).catch(reason => {
      if (active) setError(reason instanceof Error ? reason.message : "The patient dashboard could not be loaded.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);

  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());
  const upcoming = useMemo(() => appointments
    .filter(item => ["pending", "confirmed"].includes(item.status) && item.date.slice(0, 10) >= today)
    .sort((a, b) => (a.date + String(a.time)).localeCompare(b.date + String(b.time))), [appointments, today]);
  const completed = appointments.filter(item => item.status === "completed").length;
  const pending = appointments.filter(item => item.status === "pending").length;
  const nextVisit = upcoming[0];

  return (
    <div className="space-y-7">
      <section className="visual-grade relative overflow-hidden rounded-3xl p-6 text-white sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-teal-300/15 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.2em] text-teal-200">Patient home</p>
            <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">Welcome{patient?.fullName ? ", " + patient.fullName.split(" ")[0] : " back"}</h1>
            <p className="mt-3 max-w-xl text-sm leading-7 text-teal-50/80">Your appointments and care updates are gathered here. You can book a visit or review an existing request at any time.</p>
          </div>
          <Link href="/book" className="btn bg-teal-300 text-[#103b3b] hover:bg-teal-200">Book an appointment <span aria-hidden="true">→</span></Link>
        </div>
      </section>

      {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {loading ? <p className="text-sm text-slate-500" role="status">Loading your healthcare summary…</p> : <>
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Upcoming visits" value={upcoming.length} note="Pending or confirmed appointments" />
          <Metric label="Awaiting confirmation" value={pending} note="Requests with the care team" />
          <Metric label="Completed visits" value={completed} note="Appointments marked completed" />
          <Metric label="Total appointments" value={appointments.length} note="Your appointment history" />
        </section>

        <section className="grid gap-5 xl:grid-cols-[1.2fr_.8fr]">
          <article className="surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-teal-700">Next on your calendar</p><h2 className="mt-2 text-xl font-semibold text-[#103b3b]">Your next visit</h2></div>
              <Link href="/appointments" className="text-sm font-semibold text-teal-800">All appointments →</Link>
            </div>
            {nextVisit ? <div className="mt-5 rounded-2xl border border-teal-100 bg-teal-50/70 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3"><span className="rounded-full bg-white px-3 py-1 text-xs font-semibold capitalize text-teal-800">{nextVisit.status.replaceAll("_", " ")}</span><span className="text-xs text-slate-500">{nextVisit.bookingReference}</span></div>
              <h3 className="mt-4 text-lg font-semibold text-[#103b3b]">{nextVisit.doctorName}</h3>
              <p className="mt-1 text-sm text-teal-800">{nextVisit.specialization} · {nextVisit.department}</p>
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600"><span>▣ {formatDate(nextVisit.date)}</span><span>◷ {String(nextVisit.time).slice(0, 5)}</span></div>
              <Link href="/appointments" className="btn btn-quiet mt-5">View appointment details</Link>
            </div> : <div className="mt-5 rounded-2xl border border-dashed border-slate-300 p-8 text-center">
              <span aria-hidden="true" className="text-3xl text-teal-700">▣</span><h3 className="mt-3 font-semibold text-[#103b3b]">No upcoming visits</h3><p className="mt-2 text-sm text-slate-500">When you request an appointment, its status and details will appear here.</p><Link href="/book" className="btn btn-primary mt-5">Find an appointment</Link>
            </div>}
          </article>

          <article className="surface p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-teal-700">Quick actions</p><h2 className="mt-2 text-xl font-semibold text-[#103b3b]">What would you like to do?</h2>
            <div className="mt-5 space-y-3">
              <Link href="/book" className="flex min-h-16 items-center gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-teal-300 hover:bg-teal-50/60"><span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-lg text-teal-800">＋</span><span className="flex-1"><strong className="block text-sm">Book a visit</strong><span className="mt-1 block text-xs text-slate-500">Choose a department, specialist and time.</span></span><span aria-hidden="true" className="text-slate-400">→</span></Link>
              <Link href="/appointments" className="flex min-h-16 items-center gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-teal-300 hover:bg-teal-50/60"><span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-lg text-teal-800">▣</span><span className="flex-1"><strong className="block text-sm">Manage appointments</strong><span className="mt-1 block text-xs text-slate-500">Review, reschedule or cancel eligible visits.</span></span><span aria-hidden="true" className="text-slate-400">→</span></Link>
              <Link href="/notifications" className="flex min-h-16 items-center gap-4 rounded-xl border border-slate-200 p-4 transition hover:border-teal-300 hover:bg-teal-50/60"><span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-lg text-teal-800">◉</span><span className="flex-1"><strong className="block text-sm">View notifications</strong><span className="mt-1 block text-xs text-slate-500">Check updates from your care team.</span></span><span aria-hidden="true" className="text-slate-400">→</span></Link>
            </div>
          </article>
        </section>

        <section className="surface overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5"><div><h2 className="font-semibold text-[#103b3b]">Recent appointment activity</h2><p className="mt-1 text-xs text-slate-500">Your latest requests and completed visits.</p></div><Link href="/appointments" className="text-sm font-semibold text-teal-800">View history →</Link></div>
          {appointments.length ? <div className="divide-y divide-slate-100">{[...appointments].sort((a, b) => (b.date + String(b.time)).localeCompare(a.date + String(a.time))).slice(0, 4).map(item => <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div><p className="text-sm font-semibold text-slate-800">{item.doctorName}</p><p className="mt-1 text-xs text-slate-500">{item.department} · {formatDate(item.date)}</p></div><div className="flex items-center gap-3"><span className="text-xs text-slate-500">{String(item.time).slice(0, 5)}</span><span className="rounded-full bg-slate-100 px-3 py-1 text-xs capitalize text-slate-600">{item.status.replaceAll("_", " ")}</span></div></div>)}</div> : <p className="p-8 text-center text-sm text-slate-500">Your appointment activity will appear here after your first booking.</p>}
        </section>
      </>}
      <p className="text-xs leading-6 text-slate-400">MediCare is not an emergency service. If you need urgent medical help, contact local emergency services or visit an emergency department.</p>
    </div>
  );
}
