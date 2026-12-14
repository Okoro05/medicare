"use client";
import Link from "next/link";
import { useEffect,useState } from "react";
type User={fullName:string;role:string}|null;
export default function SiteHeader(){
 const [user,setUser]=useState<User>(null);const [open,setOpen]=useState(false);
 useEffect(()=>{fetch("/api/auth/me",{cache:"no-store"}).then(r=>r.json()).then(v=>setUser(v.data??null)).catch(()=>setUser(null));},[]);
 async function signOut(){await fetch("/api/auth/logout",{method:"POST"});window.location.href="/";}
 const workspace=user?(user.role==="patient"?"/appointments":user.role==="doctor"?"/admin/appointments":"/admin"):"/login";
 return <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
 <Link href="/" className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-700 text-lg font-bold text-white">M</span><span><strong className="block text-lg leading-5 text-support">MediCare</strong><small className="text-xs text-slate-500">Appointments made simpler</small></span></Link>
 <button className="rounded-lg border px-3 py-2 text-sm md:hidden" aria-expanded={open} onClick={()=>setOpen(!open)}>Menu</button>
 <nav className={(open?"absolute left-0 right-0 top-full flex flex-col border-b bg-white p-4 shadow-lg":"hidden")+" gap-6 text-sm font-medium text-slate-600 md:static md:flex md:flex-row md:border-0 md:bg-transparent md:p-0 md:shadow-none"}>
 <Link href="/#departments" onClick={()=>setOpen(false)}>Departments</Link><Link href="/#doctors" onClick={()=>setOpen(false)}>Specialists</Link>
 {user?<><Link href={workspace}>My workspace</Link><Link href="/notifications">Notifications</Link><button onClick={signOut} className="text-left">Sign out</button></>:<><Link href="/login">Sign in</Link><Link className="btn btn-primary py-2" href="/register">Create account</Link></>}
 </nav></div></header>;
}