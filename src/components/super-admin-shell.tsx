"use client";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {useEffect,useState} from "react";
type User={fullName:string;email:string;role:string}|null;
export default function SuperAdminShell({children}:{children:React.ReactNode}){
 const path=usePathname(),router=useRouter();const [user,setUser]=useState<User>(null);const [ready,setReady]=useState(false);const [mobile,setMobile]=useState(false);
 useEffect(()=>{let live=true;fetch("/api/auth/me",{cache:"no-store"}).then(r=>r.json()).then(v=>{if(!live)return;if(v.data?.role!=="super_admin"){router.replace("/login");return;}setUser(v.data);setReady(true);}).catch(()=>router.replace("/login"));return()=>{live=false};},[router]);
 async function logout(){await fetch("/api/auth/logout",{method:"POST"});router.replace("/login");router.refresh();}
 if(!ready)return <div className="grid min-h-screen place-items-center bg-slate-950 text-slate-300">Verifying platform access…</div>;
 const links=[["/super-admin","Platform overview"],["/super-admin/administrators","Administrators"]];
 return <div className="min-h-screen bg-slate-950 text-slate-100">
  {mobile&&<button type="button" aria-label="Close navigation" onClick={()=>setMobile(false)} className="fixed inset-0 z-30 bg-black/70 lg:hidden"/>}
  <aside className={"fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/10 bg-slate-900 p-5 transition-transform duration-200 "+(mobile?"translate-x-0":"-translate-x-full lg:translate-x-0")}>
   <div className="mb-8"><p className="text-lg font-semibold">MediCare Platform</p><p className="text-xs text-cyan-300">Super Admin Console</p></div>
   <nav className="space-y-2" aria-label="Platform administration">{links.map(([href,label])=><Link key={href} href={href} onClick={()=>setMobile(false)} className={"block rounded-xl px-3 py-3 text-sm transition "+(path===href?"bg-cyan-400/15 text-cyan-200":"text-slate-300 hover:bg-white/5")}>{label}</Link>)}</nav>
   <div className="mt-auto border-t border-white/10 pt-4"><p className="text-sm font-medium">{user?.fullName}</p><p className="mb-3 text-xs text-slate-400">{user?.email}</p><button onClick={logout} className="w-full rounded-lg border border-white/15 px-3 py-2 text-left text-sm transition hover:bg-white/5">Sign out</button></div>
  </aside>
  <main className="min-h-screen lg:pl-64">
   <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-white/10 bg-slate-950/95 px-4 py-4 backdrop-blur sm:px-8">
    <button type="button" aria-expanded={mobile} aria-label="Open navigation" onClick={()=>setMobile(true)} className="rounded-lg border border-white/15 px-3 py-2 text-sm text-slate-200 transition hover:bg-white/5 lg:hidden">☰ Menu</button>
    <div className="min-w-0 flex-1"><p className="text-xs uppercase tracking-[.2em] text-cyan-300">Platform governance</p><h1 className="mt-1 truncate text-xl font-semibold">{path==="/super-admin"?"System overview":"Administrator governance"}</h1></div>
    <span className="hidden rounded-full border border-cyan-200/20 bg-cyan-200/10 px-3 py-1.5 text-[11px] font-semibold text-cyan-100 sm:inline-flex">Super Admin</span>
   </header>
   <div className="mx-auto max-w-7xl p-4 sm:p-8">{children}</div>
  </main>
 </div>;
}
