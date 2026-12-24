"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        setError(payload.error === "RATE_LIMITED"
          ? "Too many sign-in attempts. Please wait before trying again."
          : "The email address or password is incorrect.");
        return;
      }
      const requested = new URLSearchParams(window.location.search).get("next");
      const safeNext = requested && requested.startsWith("/") && !requested.startsWith("//") ? requested : null;
      const destinations: Record<string, string> = {
        patient: "/patient",
        doctor: "/admin/appointments",
        receptionist: "/admin",
        admin: "/admin",
        super_admin: "/super-admin"
      };
      router.replace(safeNext ?? destinations[payload.data.role] ?? "/login");
      router.refresh();
    } catch {
      setError("We could not reach MediCare. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="mc-auth-page">
    <section className="mc-auth-aside">
      <Link href="/" className="mc-brand mc-auth-brand"><span className="mc-brand-mark">M+</span><span>Medi<span>Care</span><small>Appointments made simpler</small></span></Link>
      <div className="mc-auth-message"><span className="mc-kicker mc-kicker-light">Welcome back</span><h1>Your care journey, organised in one place.</h1><p>Sign in to manage appointments, check visit details and stay connected with your care team.</p><div className="mc-auth-points"><span>✓ Secure account access</span><span>✓ Appointment updates</span><span>✓ Your own patient workspace</span></div></div>
      <p className="mc-auth-aside-foot">MediCare · Healthcare appointment coordination</p>
    </section>
    <section className="mc-auth-main">
      <form onSubmit={submit} className="mc-auth-card">
        <Link href="/" className="mc-auth-back">← Back to home</Link>
        <span className="mc-kicker">Your account</span>
        <h2>Sign in to MediCare</h2>
        <p className="mc-auth-subtitle">Enter the email and password linked to your account.</p>
        {error && <div className="mc-auth-error" role="alert">{error}</div>}
        <label className="mc-auth-label">Email address<input className="field" required type="email" autoComplete="email" value={email} onChange={event=>setEmail(event.target.value)} placeholder="you@example.com"/></label>
        <label className="mc-auth-label">Password<input className="field" required type="password" autoComplete="current-password" value={password} onChange={event=>setPassword(event.target.value)} placeholder="Enter your password"/></label>
        <button className="btn btn-primary mc-auth-submit" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"} <span aria-hidden="true">→</span></button>
        <p className="mc-auth-switch">New to MediCare? <Link href="/register">Create a patient account</Link></p>
        <p className="mc-auth-privacy">Your account is protected by MediCare's secure sign-in process. Never share your password with anyone.</p>
      </form>
    </section>
  </main>;
}
