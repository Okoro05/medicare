"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type User = { fullName: string; email: string; role: string } | null;

const links = [
  { href: "/super-admin", label: "Platform overview", icon: "▦" },
  { href: "/super-admin/administrators", label: "Administrators", icon: "♙" }
];

function isCurrentPath(pathname: string, href: string) {
  return href === "/super-admin" ? pathname === href : pathname === href || pathname.startsWith(href + "/");
}

export default function SuperAdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User>(null);
  const [ready, setReady] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok || payload.data?.role !== "super_admin") {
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
      router.replace("/login");
      router.refresh();
    }
  }

  if (!ready || !user) {
    return <div className="grid min-h-screen place-items-center bg-slate-950 text-sm text-slate-300" role="status">Verifying platform access…</div>;
  }

  const pageName = pathname === "/super-admin"
    ? "Platform overview"
    : pathname.split("/").filter(Boolean).at(-1)?.replaceAll("-", " ") ?? "Platform governance";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {mobileOpen && (
        <button type="button" aria-label="Close navigation" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-30 bg-black/70 lg:hidden" />
      )}
      <aside className={"fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-white/10 bg-slate-900 p-5 shadow-2xl transition-transform duration-200 " + (mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0")}>
        <Link href="/super-admin" onClick={() => setMobileOpen(false)} className="mb-8 flex items-center gap-3">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-300 font-bold text-slate-950">M</span>
          <span>
            <span className="block text-base font-semibold">MediCare Platform</span>
            <span className="mt-0.5 block text-xs text-cyan-300">Super Admin Console</span>
          </span>
        </Link>
        <nav className="space-y-2" aria-label="Platform administration">
          <p className="mb-3 px-3 text-[10px] font-semibold uppercase tracking-[.2em] text-slate-500">Governance</p>
          {links.map(link => {
            const active = isCurrentPath(pathname, link.href);
            return (
              <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined} onClick={() => setMobileOpen(false)} className={"flex min-h-11 items-center gap-3 rounded-xl px-3 py-3 text-sm transition-colors " + (active ? "bg-cyan-300/15 font-semibold text-cyan-100" : "text-slate-300 hover:bg-white/5 hover:text-white")}>
                <span aria-hidden="true" className="w-5 text-center text-cyan-300">{link.icon}</span>{link.label}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto border-t border-white/10 pt-4">
          <div className="mb-4 flex items-center gap-3 px-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-cyan-300/15 text-xs font-semibold text-cyan-100">
              {user.fullName.split(" ").map(part => part[0]).slice(0, 2).join("").toUpperCase()}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{user.fullName}</span>
              <span className="block truncate text-xs text-slate-400">{user.email}</span>
            </span>
          </div>
          <button type="button" disabled={signingOut} onClick={logout} className="min-h-11 w-full rounded-lg border border-white/15 px-3 py-2 text-left text-sm transition hover:bg-white/5 disabled:opacity-60">
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </aside>
      <main className="min-h-screen lg:pl-[264px]">
        <header className="sticky top-0 z-20 flex min-h-[72px] items-center gap-3 border-b border-white/10 bg-slate-950/95 px-4 py-4 backdrop-blur sm:px-8">
          <button type="button" aria-label="Open navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/15 text-lg text-slate-200 transition hover:bg-white/5 lg:hidden">☰</button>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] uppercase tracking-[.2em] text-cyan-300">Platform governance</p>
            <h1 className="mt-1 truncate text-lg font-semibold capitalize sm:text-xl">{pageName}</h1>
          </div>
          <span className="hidden rounded-full border border-cyan-200/20 bg-cyan-200/10 px-3 py-1.5 text-[11px] font-semibold text-cyan-100 sm:inline-flex">Super Admin</span>
        </header>
        <div className="route-transition mx-auto min-h-[calc(100vh-72px)] max-w-[1600px] p-4 sm:p-6 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
