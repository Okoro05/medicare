"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { workspaceLabels, workspaceNavigation, type WorkspaceKey } from "@/lib/medicare-design";

export function WorkspaceNavigation({workspace,children}:{workspace:WorkspaceKey;children:React.ReactNode}) {
  const pathname=usePathname();
  const router=useRouter();
  const [mobileOpen,setMobileOpen]=useState(false);
  const [signingOut,setSigningOut]=useState(false);
  const items=workspaceNavigation[workspace];
  const groups=[...new Set(items.map(item=>item.group))];
  const active=(href:string)=>href.includes("?")?pathname===href.split("?")[0]:href==="/patient"||href==="/admin"||href==="/super-admin"?pathname===href:pathname===href||pathname.startsWith(href+"/");
  async function signOut(){if(signingOut)return;setSigningOut(true);try{await fetch("/api/auth/logout",{method:"POST"});}finally{router.replace("/");router.refresh();}}
  return <div className="min-h-screen bg-[#f7fafc] text-ink-900">
    {mobileOpen&&<button aria-label="Close navigation" onClick={()=>setMobileOpen(false)} className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden"/>}
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-slate-200 bg-white transition-transform duration-medium lg:translate-x-0 ${mobileOpen?"translate-x-0":"-translate-x-full"}`}>
      <div className="border-b border-slate-100 px-5 py-6"><Link href="/" className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-700 to-accent-700 text-lg font-bold text-white">M+</span><span><b className="block text-lg tracking-tight text-brand-900">MediCare</b><small className="mt-0.5 block text-xs text-ink-500">{workspaceLabels[workspace]}</small></span></Link></div>
      <nav aria-label={workspaceLabels[workspace]} className="flex-1 space-y-6 overflow-y-auto px-3 py-5">{groups.map(group=><section key={group}><h2 className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[.16em] text-slate-400">{group}</h2><div className="space-y-1">{items.filter(item=>item.group===group).map(item=><Link key={item.href} href={item.href} onClick={()=>setMobileOpen(false)} aria-current={active(item.href)?"page":undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${active(item.href)?"bg-brand-50 text-brand-800":"text-ink-600 hover:bg-slate-50 hover:text-ink-900"}`}><span className={`h-1.5 w-1.5 rounded-full ${active(item.href)?"bg-accent-500":"bg-slate-300"}`} aria-hidden="true"/>{item.label}</Link>)}</div></section>)}</nav>
      <div className="border-t border-slate-100 p-4"><button type="button" disabled={signingOut} onClick={signOut} className="flex min-h-11 w-full items-center rounded-lg px-3 text-left text-sm text-ink-600 hover:bg-slate-50 disabled:opacity-60">{signingOut?"Signing out…":"Sign out"}</button></div>
    </aside>
    <div className="min-h-screen lg:pl-[264px]"><header className="sticky top-0 z-20 flex min-h-[68px] items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-7"><button type="button" aria-label="Open navigation" aria-expanded={mobileOpen} onClick={()=>setMobileOpen(true)} className="grid h-10 w-10 place-items-center rounded-lg border border-slate-200 text-lg lg:hidden">☰</button><div className="min-w-0 flex-1"><p className="text-xs text-ink-500">MediCare / {workspaceLabels[workspace]}</p><p className="truncate text-sm font-semibold text-ink-900">Healthcare workspace</p></div><span className="hidden rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 sm:inline-flex">{workspaceLabels[workspace]}</span></header><main className="route-transition mx-auto min-h-[calc(100vh-68px)] max-w-[1440px] p-4 sm:p-6 lg:p-8">{children}</main></div>
  </div>;
}
