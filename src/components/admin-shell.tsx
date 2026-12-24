"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

type StaffRole = "admin" | "receptionist" | "doctor";
type User = { id: string; fullName: string; email: string; role: StaffRole } | null;
type NavItem = { href: string; label: string; icon: string; roles: StaffRole[] };
type NavGroup = { label: string; items: NavItem[] };

const navigation: NavGroup[] = [
  {
    label: "Workspace",
    items: [
      { href: "/admin", label: "Overview", icon: "▦", roles: ["admin", "receptionist", "doctor"] },
      { href: "/admin/appointments", label: "Appointments", icon: "▣", roles: ["admin", "receptionist", "doctor"] },
      { href: "/admin/patients", label: "Patients", icon: "♙", roles: ["admin", "receptionist"] },
      { href: "/admin/reports", label: "Reports", icon: "▤", roles: ["admin"] }
    ]
  },
  {
    label: "Directory",
    items: [
      { href: "/admin/doctors", label: "Doctors", icon: "✚", roles: ["admin"] },
      { href: "/admin/departments", label: "Departments", icon: "⌂", roles: ["admin"] },
      { href: "/admin/staff", label: "Receptionists", icon: "♧", roles: ["admin"] }
    ]
  },
  {
    label: "Governance",
    items: [
      { href: "/admin/audit", label: "Audit trail", icon: "◷", roles: ["admin"] },
      { href: "/admin/system-health", label: "System health", icon: "◉", roles: ["admin"] }
    ]
  }
];

function isCurrentPath(pathname: string, href: string) {
  return href === "/admin" ? pathname === href : pathname === href || pathname.startsWith(href + "/");
}

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User>(null);
  const [ready, setReady] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (pathname === "/admin/setup" || pathname.endsWith("/login")) return;
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async response => {
        const payload = await response.json();
        if (!response.ok || !payload.data || !["admin", "receptionist", "doctor"].includes(payload.data.role)) {
          router.replace("/login");
          return;
        }
        if (active) {
          setUser(payload.data as User);
          setReady(true);
        }
      })
      .catch(() => router.replace("/login"));
    return () => { active = false; };
  }, [pathname, router]);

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

  const visibleGroups = useMemo(
    () => navigation.map(group => ({
      ...group,
      items: group.items.filter(item => user && item.roles.includes(user.role))
    })).filter(group => group.items.length > 0),
    [user]
  );

  if (pathname === "/admin/setup" || pathname.endsWith("/login")) return <>{children}</>;
  if (!ready || !user) {
    return <div className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500" role="status">Verifying staff access…</div>;
  }

  const pageName = pathname === "/admin"
    ? "Overview"
    : pathname.split("/").filter(Boolean).at(-1)?.replaceAll("-", " ") ?? "Workspace";

  return (
    <div className="min-h-screen bg-[#f4f7fa] text-slate-800">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-30 bg-slate-950/55 lg:hidden"
        />
      )}

      <aside className={"fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-white/10 bg-[#102d45] text-white shadow-2xl transition-transform duration-200 " + (mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0")}>
        <div className="border-b border-white/10 px-6 py-6">
          <Link href="/admin" className="flex items-center gap-3" onClick={() => setMobileOpen(false)}>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-400 text-lg font-bold text-slate-950">M</span>
            <span>
              <span className="block font-semibold tracking-tight">MediCare</span>
              <span className="mt-0.5 block text-xs text-slate-400">Care operations</span>
            </span>
          </Link>
          <p className="mt-6 text-[10px] font-semibold uppercase tracking-[.2em] text-teal-300">Staff workspace</p>
        </div>

        <nav className="flex-1 space-y-7 overflow-y-auto px-3 py-6" aria-label="Staff workspace navigation">
          {visibleGroups.map(group => (
            <section key={group.label} aria-label={group.label}>
              <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[.18em] text-slate-500">{group.label}</p>
              <div className="space-y-1">
                {group.items.map(item => {
                  const active = isCurrentPath(pathname, item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => setMobileOpen(false)}
                      className={"flex min-h-11 items-center gap-3 rounded-xl px-3 py-3 text-sm transition-colors " + (active ? "bg-white/10 font-semibold text-white shadow-inner" : "text-slate-300 hover:bg-white/5 hover:text-white")}
                    >
                      <span aria-hidden="true" className="w-5 text-center text-teal-300">{item.icon}</span>
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </nav>

        <div className="border-t border-white/10 p-4">
          <Link href="/notifications" onClick={() => setMobileOpen(false)} className="mb-4 flex min-h-11 items-center rounded-lg px-3 py-2 text-sm text-slate-300 transition hover:bg-white/5 hover:text-white">
            <span aria-hidden="true" className="mr-3 text-teal-300">◉</span>Notifications
          </Link>
          <div className="mb-3 flex items-center gap-3 px-2">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-xs font-semibold text-teal-200">
              {user.fullName.split(" ").map(part => part[0]).slice(0, 2).join("").toUpperCase()}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{user.fullName}</span>
              <span className="mt-0.5 block text-xs capitalize text-slate-400">{user.role.replace("_", " ")}</span>
            </span>
          </div>
          <button type="button" disabled={signingOut} onClick={logout} className="min-h-11 w-full rounded-xl border border-white/15 px-3 py-2.5 text-left text-sm text-slate-300 transition hover:bg-white/5 disabled:opacity-60">
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[264px]">
        <header className="sticky top-0 z-20 flex min-h-[68px] items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" aria-label="Open navigation" aria-expanded={mobileOpen} onClick={() => setMobileOpen(true)} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 text-lg text-slate-700 transition hover:bg-slate-50 lg:hidden">☰</button>
            <div className="min-w-0">
              <p className="text-xs text-slate-500">MediCare / Staff workspace</p>
              <h1 className="mt-0.5 truncate text-sm font-semibold capitalize text-[#102d45]">{pageName}</h1>
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-3">
            <span className="hidden max-w-[240px] truncate text-xs text-slate-500 md:block">{user.email}</span>
            <span aria-hidden="true" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
              {user.fullName.split(" ").map(part => part[0]).slice(0, 2).join("").toUpperCase()}
            </span>
          </div>
        </header>
        <main className="route-transition mx-auto min-h-[calc(100vh-68px)] max-w-[1600px] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
