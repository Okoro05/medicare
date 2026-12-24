"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { WorkspaceNavigation } from "@/components/workspace-navigation";
import type { WorkspaceKey } from "@/lib/medicare-design";

type StaffRole="admin"|"receptionist"|"doctor";
type User={id:string;fullName:string;email:string;role:StaffRole}|null;

export default function AdminShell({children}:{children:React.ReactNode}) {
  const pathname=usePathname();
  const router=useRouter();
  const [user,setUser]=useState<User>(null);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    if(pathname==="/admin/setup"||pathname.endsWith("/login"))return;
    let active=true;
    fetch("/api/auth/me",{cache:"no-store"}).then(async response=>{
      const payload=await response.json();
      if(!response.ok||!payload.data||!["admin","receptionist","doctor"].includes(payload.data.role)){router.replace("/login");return;}
      if(active){setUser(payload.data as User);setReady(true);}
    }).catch(()=>router.replace("/login"));
    return ()=>{active=false;};
  },[pathname,router]);
  if(pathname==="/admin/setup"||pathname.endsWith("/login"))return <>{children}</>;
  if(!ready||!user)return <div className="grid min-h-screen place-items-center bg-[#f7fafc] text-sm text-ink-600" role="status">Verifying staff access…</div>;
  const workspace:WorkspaceKey=user.role==="admin"?"clinic-admin":user.role==="doctor"?"doctor":"receptionist";
  return <WorkspaceNavigation workspace={workspace}>{children}</WorkspaceNavigation>;
}
