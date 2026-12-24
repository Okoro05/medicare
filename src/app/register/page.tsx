"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", password: "", confirm: "" });
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function update(field: keyof typeof form, value: string) {
    setForm(previous => ({ ...previous, [field]: value }));
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!accepted) { setError("Please read and accept the privacy notice before creating your account."); return; }
    if (form.password !== form.confirm) { setError("The passwords do not match."); return; }
    setBusy(true);
    try {
      const response = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName: form.fullName, email: form.email, phone: form.phone, password: form.password, privacyConsent: accepted })
      });
      const payload = await response.json();
      if (!response.ok || !payload.success) {
        setError(payload.error === "EMAIL_ALREADY_REGISTERED"
          ? "An account already exists with this email. Sign in instead."
          : payload.error === "RATE_LIMITED"
            ? "Too many account creation attempts. Please try again later."
            : "We could not create your account. Check your details and password, then try again.");
        return;
      }
      router.replace("/patient");
      router.refresh();
    } catch {
      setError("We could not reach MediCare. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="mc-auth-page mc-auth-register">
    <section className="mc-auth-aside">
      <Link href="/" className="mc-brand mc-auth-brand"><span className="mc-brand-mark">M+</span><span>Medi<span>Care</span><small>Appointments made simpler</small></span></Link>
      <div className="mc-auth-message"><span className="mc-kicker mc-kicker-light">Get started</span><h1>A simpler way to manage your appointments.</h1><p>Create your patient account to request visits, review appointment details and receive updates from your care team.</p><div className="mc-auth-points"><span>✓ Book appointments online</span><span>✓ Track request status</span><span>✓ Keep your appointment history together</span></div></div>
      <p className="mc-auth-aside-foot">MediCare · Healthcare appointment coordination</p>
    </section>
    <section className="mc-auth-main">
      <form onSubmit={submit} className="mc-auth-card">
        <Link href="/" className="mc-auth-back">← Back to home</Link>
        <span className="mc-kicker">Patient registration</span>
        <h2>Create your account</h2>
        <p className="mc-auth-subtitle">Your account is for booking and managing your own appointments.</p>
        {error && <div className="mc-auth-error" role="alert">{error}</div>}
        <div className="mc-auth-fields">
          <label className="mc-auth-label mc-span-two">Full name<input className="field" required minLength={2} maxLength={160} autoComplete="name" value={form.fullName} onChange={event=>update("fullName",event.target.value)} placeholder="Your full name"/></label>
          <label className="mc-auth-label">Email address<input className="field" required type="email" autoComplete="email" value={form.email} onChange={event=>update("email",event.target.value)} placeholder="you@example.com"/></label>
          <label className="mc-auth-label">Phone number<input className="field" required type="tel" autoComplete="tel" value={form.phone} onChange={event=>update("phone",event.target.value)} placeholder="Your phone number"/></label>
          <label className="mc-auth-label">Password<input className="field" required type="password" minLength={12} autoComplete="new-password" value={form.password} onChange={event=>update("password",event.target.value)} placeholder="At least 12 characters"/></label>
          <label className="mc-auth-label">Confirm password<input className="field" required type="password" autoComplete="new-password" value={form.confirm} onChange={event=>update("confirm",event.target.value)} placeholder="Enter password again"/></label>
        </div>
        <label className="mc-auth-consent"><input type="checkbox" checked={accepted} onChange={event=>setAccepted(event.target.checked)}/><span>I have read and accept the <Link href="/privacy">privacy notice</Link> and understand this account is for appointment coordination.</span></label>
        <button className="btn btn-primary mc-auth-submit" type="submit" disabled={busy || !accepted}>{busy ? "Creating account…" : "Create patient account"} <span aria-hidden="true">→</span></button>
        <p className="mc-auth-switch">Already registered? <Link href="/login">Sign in</Link></p>
        <p className="mc-auth-privacy">Do not include emergency or highly sensitive medical information in your account registration.</p>
      </form>
    </section>
  </main>;
}
