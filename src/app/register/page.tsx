"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function RegisterPage() {
  const router=useRouter();
  const [form,setForm]=useState({fullName:"",email:"",phone:"",password:"",confirm:""});
  const [accepted,setAccepted]=useState(false);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  function update(field:keyof typeof form,value:string){setForm(previous=>({...previous,[field]:value}));}
  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();setError("");
    if(!accepted){setError("Please read and accept the privacy notice before creating your account.");return;}
    if(form.password!==form.confirm){setError("The passwords do not match.");return;}
    setBusy(true);
    try{
      const response=await fetch("/api/auth/register",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({fullName:form.fullName,email:form.email,phone:form.phone,password:form.password,privacyConsent:accepted})});
      const payload=await response.json();
      if(!response.ok||!payload.success){setError(payload.error==="EMAIL_ALREADY_REGISTERED"?"An account already exists with this email. Sign in instead.":payload.error==="RATE_LIMITED"?"Too many account creation attempts. Please try again later.":"We could not create your account. Check your details and password, then try again.");return;}
      router.replace("/patient");router.refresh();
    }catch{setError("We could not reach MediCare. Check your connection and try again.");}
    finally{setBusy(false);}
  }
  return <main className="mc-auth-stage mc-auth-stage-register">
    <div className="mc-auth-orb mc-auth-orb-one"/><div className="mc-auth-orb mc-auth-orb-two"/>
    <form onSubmit={submit} className="mc-auth-card mc-auth-card-wide" aria-labelledby="register-title">
      <Link href="/" className="mc-auth-logo" aria-label="MediCare home"><span className="mc-auth-mark">M+</span><span>Medi<b>Care</b><small>Healthcare appointment platform</small></span></Link>
      <div className="mc-auth-heading"><span className="mc-auth-kicker">Patient registration</span><h1 id="register-title">Create your account</h1><p>Set up your patient account to request and manage appointments.</p></div>
      {error&&<div className="mc-auth-alert" role="alert"><span aria-hidden="true">!</span>{error}</div>}
      <div className="mc-auth-form-grid">
        <div className="mc-auth-field mc-auth-span-two"><label htmlFor="fullName">Full name</label><input id="fullName" className="field" required minLength={2} maxLength={160} autoComplete="name" value={form.fullName} onChange={e=>update("fullName",e.target.value)} placeholder="Your full name"/></div>
        <div className="mc-auth-field"><label htmlFor="email">Email address</label><input id="email" className="field" required type="email" autoComplete="email" value={form.email} onChange={e=>update("email",e.target.value)} placeholder="you@example.com"/></div>
        <div className="mc-auth-field"><label htmlFor="phone">Phone number</label><input id="phone" className="field" required type="tel" autoComplete="tel" value={form.phone} onChange={e=>update("phone",e.target.value)} placeholder="Your phone number"/></div>
        <div className="mc-auth-field"><label htmlFor="password">Password</label><input id="password" className="field" required type="password" minLength={12} autoComplete="new-password" value={form.password} onChange={e=>update("password",e.target.value)} placeholder="At least 12 characters"/></div>
        <div className="mc-auth-field"><label htmlFor="confirm">Confirm password</label><input id="confirm" className="field" required type="password" autoComplete="new-password" value={form.confirm} onChange={e=>update("confirm",e.target.value)} placeholder="Enter password again"/></div>
      </div>
      <label className="mc-auth-consent"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/><span>I have read and accept the <Link href="/privacy">privacy notice</Link> and understand this account is for appointment coordination.</span></label>
      <button className="mc-auth-submit" type="submit" disabled={busy||!accepted}>{busy?"Creating your account…":"Create patient account"}<span aria-hidden="true">→</span></button>
      <p className="mc-auth-switch">Already registered? <Link href="/login">Log in</Link></p>
      <p className="mc-auth-legal">Do not include emergency or highly sensitive medical information in your account registration.</p>
    </form>
    <Link href="/" className="mc-auth-back-home">← Back to MediCare</Link>
  </main>;
}
