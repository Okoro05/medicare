"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type User = { fullName: string; role: string } | null;

function workspaceFor(role: string) {
  if (role === "patient") return "/patient";
  if (role === "doctor") return "/admin/appointments";
  if (role === "super_admin") return "/super-admin";
  return "/admin";
}

export default function SiteHeader() {
  const [user, setUser] = useState<User>(null);
  const [open, setOpen] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { cache: "no-store" })
      .then(async response => {
        const payload = await response.json();
        if (active) setUser(response.ok ? payload.data ?? null : null);
      })
      .catch(() => { if (active) setUser(null); })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, []);

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    window.location.assign("/");
  }

  return <header className="mc-site-header">
    <div className="mc-wrap mc-header-inner">
      <Link href="/" className="mc-brand" aria-label="MediCare home"><span className="mc-brand-mark">M+</span><span>Medi<span>Care</span><small>Appointments made simpler</small></span></Link>
      <button type="button" className="mc-mobile-menu" aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open} onClick={() => setOpen(value => !value)}>{open ? "×" : "☰"}</button>
      <nav className={"mc-main-nav " + (open ? "is-open" : "")} aria-label="Main navigation">
        <Link href="/#departments" onClick={() => setOpen(false)}>Departments</Link>
        <Link href="/#doctors" onClick={() => setOpen(false)}>Specialists</Link>
        {user ? <>
          <Link href={workspaceFor(user.role)} onClick={() => setOpen(false)}>My workspace</Link>
          <Link href="/notifications" onClick={() => setOpen(false)}>Notifications</Link>
          <button type="button" onClick={signOut}>Sign out</button>
        </> : <>
          <Link href="/login" onClick={() => setOpen(false)}>Sign in</Link>
          <Link href="/register" className="mc-nav-cta" onClick={() => setOpen(false)}>Create account <span aria-hidden="true">→</span></Link>
        </>}
      </nav>
      {checking && <span className="sr-only" role="status">Checking account…</span>}
    </div>
  </header>;
}
