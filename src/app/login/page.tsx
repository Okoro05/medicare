"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router=useRouter();
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setError("");
    try{
      const response=await fetch("/api/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password})});
      const payload=await response.json();
      if(!response.ok||!payload.success){setError(payload.error==="RATE_LIMITED"?"Too many sign-in attempts. Please wait before trying again.":"Email or password is incorrect. Check your details and try again.");return;}
      const requested=new URLSearchParams(window.location.search).get("next");
      const safeNext=requested&&requested.startsWith("/")&&!requested.startsWith("//")?requested:null;
      const destinations:Record<string,string>={patient:"/patient",doctor:"/admin/appointments",receptionist:"/admin",admin:"/admin",super_admin:"/super-admin"};
      router.replace(safeNext??destinations[payload.data.role]??"/login");router.refresh();
    }catch{setError("We could not reach MediCare. Check your connection and try again.");}
    finally{setBusy(false);}
  }
  return <main className="mc-auth-stage">
    <div className="mc-auth-orb mc-auth-orb-one"/><div className="mc-auth-orb mc-auth-orb-two"/>
    <form onSubmit={submit} className="mc-auth-card" aria-labelledby="login-title">
      <Link href="/" className="mc-auth-logo" aria-label="MediCare home"><span className="mc-auth-mark">M+</span><span>Medi<b>Care</b><small>Healthcare appointment platform</small></span></Link>
      <div className="mc-auth-heading"><span className="mc-auth-kicker">Welcome back</span><h1 id="login-title">Log in</h1><p>Sign in to continue to your MediCare workspace.</p></div>
      {error&&<div className="mc-auth-alert" role="alert"><span aria-hidden="true">!</span>{error}</div>}
      <div className="mc-auth-field"><label htmlFor="email">Email address</label><input id="email" className="field" type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></div>
      <div className="mc-auth-field"><label htmlFor="password">Password</label><input id="password" className="field" type="password" required autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password"/></div>
      <p className="mc-auth-help">If you cannot access your account, contact your clinic administrator for assistance.</p>
      <button className="mc-auth-submit" type="submit" disabled={busy}>{busy?"Signing you in…":"Log in"}<span aria-hidden="true">→</span></button>
      <p className="mc-auth-switch">New to MediCare? <Link href="/register">Create a patient account</Link></p>
      <p className="mc-auth-legal">By continuing, you agree to use this account for your own authorised healthcare activities. <Link href="/privacy">Privacy notice</Link>.</p>
    </form>
    <Link href="/" className="mc-auth-back-home">← Back to MediCare</Link>
  </main>;
}
