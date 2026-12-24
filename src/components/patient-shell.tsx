"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type PatientUser = { fullName: string; email: string; role: string } | null;
const links = [
  { href: "/patient", label: "Home", icon: "▦" },
  { href: "/book", label: "Book an appointment", icon: "＋" },
  { href: "/appointments", label: "My appointments", icon: "▣" },
  { href: "/notifications", label: "Notifications", icon: "◉" },
  { href: "/#doctors", label: "Find a specialist", icon: "✚" }
];

export default function PatientShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<PatientUser>(null);
  const [ready, setReady] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok || payload.data?.role !== "patient") {
          router.replace("/login");
          return;
        }
        if (active) {
          setUser(payload.data);
          setReady(true);
        }
      })
      .catch(() => router.replace("/login"));
    return () => { active = false; };
  }, [router]);

  async function logout() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      router.replace("/");
      router.refresh();
    }
  }

  if (!ready || !user) {
    return <div className="grid min-h-screen place-items-center bg-[#f4f8f8] text-sm text-slate-500" role="status">Loading your patient portal…</div>;
  }

  return (
    <div className="min-h-screen bg-[#f4f8f8] text-slate-800">
      {mobileOpen && <button type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-30 bg-slate-950/55 lg:hidden" />}
      <aside className={"fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-teal-950/10 bg-[#103b3b] text-white shadow-2xl transition-transform duration-200 " + (mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0")}>
        <div className="border-b border-white/10 px-6 py-6">
          <Link href="/patient" onClick={() => setMobileOpen(false)} className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-300 text-lg font-bold text-[#103b3b]">M</span>
            <span><span className="block font-semibold tracking-tight">MediCare</span><span className="mt-0.5 block text-xs text-teal-100/70">Patient portal</span></span>
          </Link>
          <p className="mt-6 text-[10px] font-semibold uppercase tracking-[.2em] text-teal-200">Your healthcare</p>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-6" aria-label="Patient portal navigation">
          {links.map(link => {
            const active = link.href === "/patient" ? pathname === "/patient" : link.href !== "/#doctors" && pathname === link.href;
            return <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined} onClick={() => setMobileOpen(false)} className={"flex min-h-11 items-center gap-3 rounded-xl px-3 py-3 text-sm transition-colors " + (active ? "bg-white/10 font-semibold text-white" : "text-teal-50/80 hover:bg-white/5 hover:text-white")}>
              <span aria-hidden="true" className="w-5 text-center text-teal-200">{link.icon}</span>{link.label}
            </Link>;
          })}
        </nav>
        <div className="border-t border-white/10 p-4">
          <div className="mb-4 flex items-center gap-3 px-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-semibold text-teal-100">{user.fullName.split(" ").map(part => part[0]).slice(0, 2).join("").toUpperCase()}</span>
            <span className="min-w-0"><span className="block truncate text-sm font-medium">{user.fullName}</span><span className="block truncate text-xs text-teal-100/60">{user.email}</span></span>
          </div>
          <button type="button" disabled={signingOut} onClick={logout} className="min-h-11 w-full rounded-xl border border-white/15 px-3 py-2.5 text-left text-sm text-teal-50/80 transition hover:bg-white/5 disabled:opacity-60">{signingOut ? "Signing out…" : "Sign out"}</button>
        </div>
      </aside>
      <div className="min-h-screen lg:pl-[264px]">
        <header className="sticky top-0 z-20 flex min-h-[68px] items-center justify-between gap-3 border-b border-teal-950/10 bg-white/90 px-4 py-3 backdrop-blur sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" aria-label="Open navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 text-lg text-slate-700 lg:hidden">☰</button>
            <div><p className="text-xs text-slate-500">MediCare / Patient portal</p><p className="mt-0.5 text-sm font-semibold text-[#103b3b]">Your care, in one place</p></div>
          </div>
          <span className="hidden rounded-full bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 sm:inline-flex">Patient account</span>
        </header>
        <main className="route-transition mx-auto min-h-[calc(100vh-68px)] max-w-[1500px] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
