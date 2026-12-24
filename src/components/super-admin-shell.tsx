"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { WorkspaceNavigation } from "@/components/workspace-navigation";

type User={fullName:string;email:string;role:string}|null;
export default function SuperAdminShell({children}:{children:React.ReactNode}) {
  const router=useRouter();
  const [ready,setReady]=useState(false);
  const [user,setUser]=useState<User>(null);
  useEffect(()=>{
    let active=true;
    fetch("/api/auth/me",{cache:"no-store"}).then(async response=>{
      const payload=await response.json();
      if(!response.ok||payload.data?.role!=="super_admin"){router.replace("/login");return;}
      if(active){setUser(payload.data);setReady(true);}
    }).catch(()=>router.replace("/login"));
    return ()=>{active=false;};
  },[router]);
  if(!ready||!user)return <div className="grid min-h-screen place-items-center bg-[#f7fafc] text-sm text-ink-600" role="status">Verifying platform access…</div>;
  return <WorkspaceNavigation workspace="super-admin">{children}</WorkspaceNavigation>;
}
