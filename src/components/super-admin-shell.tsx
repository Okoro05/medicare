"use client";
import Link from "next/link";
import {usePathname,useRouter} from "next/navigation";
import {useEffect,useState} from "react";
type User={fullName:string;email:string;role:string}|null;
export default function SuperAdminShell({children}:{children:React.ReactNode}){
 const path=usePathname(),router=useRouter();const [user,setUser]=useState<User>(null);const [ready,setReady]=useState(false);
 useEffect(()=>{let live=true;fetch("/api/auth/me",{cache:"no-store"}).then(r=>r.json()).then(v=>{if(!live)return;if(v.data?.role!=="super_admin"){router.replace("/login");return;}setUser(v.data);setReady(true);}).catch(()=>router.replace("/login"));return()=>{live=false};},[router]);
 async function logout(){await fetch("/api/auth/logout",{method:"POST"});router.replace("/login");router.refresh();}
 if(!ready)return <div className="grid min-h-screen place-items-center bg-slate-950 text-slate-300">Verifying platform access…</div>;
 const links=[["/super-admin","Platform overview"],["/super-admin/administrators","Administrators"],["/admin/audit","Audit trail"],["/admin/system-health","System health"]];
 return <div className="min-h-screen bg-slate-950 text-slate-100"><aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-white/10 bg-slate-900 p-5 lg:block"><div className="mb-8"><p className="text-lg font-semibold">MediCare Platform</p><p className="text-xs text-cyan-300">Super Admin Console</p></div><nav className="space-y-2">{links.map(([href,label])=><Link key={href} href={href} className={"block rounded-xl px-3 py-3 text-sm "+(path===href?"bg-cyan-400/15 text-cyan-200":"text-slate-300 hover:bg-white/5")}>{label}</Link>)}</nav><div className="absolute bottom-5 left-5 right-5 border-t border-white/10 pt-4"><p className="text-sm font-medium">{user?.fullName}</p><p className="mb-3 text-xs text-slate-400">{user?.email}</p><button onClick={logout} className="w-full rounded-lg border border-white/15 px-3 py-2 text-left text-sm">Sign out</button></div></aside><main className="lg:pl-64"><header className="border-b border-white/10 px-5 py-5 sm:px-8"><p className="text-xs uppercase tracking-[.2em] text-cyan-300">Platform governance</p><h1 className="mt-1 text-xl font-semibold">{path==="/super-admin"?"System overview":"Administrator governance"}</h1></header><div className="mx-auto max-w-7xl p-5 sm:p-8">{children}</div></main></div>;
}
