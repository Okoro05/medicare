"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { WorkspaceNavigation } from "@/components/workspace-navigation";

type PatientUser = { fullName:string; email:string; role:string } | null;

export default function PatientShell({children}:{children:React.ReactNode}) {
  const router=useRouter();
  const [ready,setReady]=useState(false);
  const [user,setUser]=useState<PatientUser>(null);
  useEffect(()=>{
    let active=true;
    fetch("/api/auth/me",{cache:"no-store"}).then(async response=>{
      const payload=await response.json();
      if(!response.ok||payload.data?.role!=="patient"){router.replace("/login");return;}
      if(active){setUser(payload.data);setReady(true);}
    }).catch(()=>router.replace("/login"));
    return ()=>{active=false;};
  },[router]);
  if(!ready||!user)return <div className="grid min-h-screen place-items-center bg-[#f7fafc] text-sm text-ink-600" role="status"><div className="flex items-center gap-3"><span className="h-2 w-2 animate-pulse rounded-full bg-accent-500"/><span>Verifying your patient account…</span></div></div>;
  return <WorkspaceNavigation workspace="patient">{children}</WorkspaceNavigation>;
}
