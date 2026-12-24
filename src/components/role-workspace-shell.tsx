"use client";

import {useEffect,useState} from "react";
import {useRouter} from "next/navigation";
import {WorkspaceNavigation} from "@/components/workspace-navigation";
import type {WorkspaceKey} from "@/lib/medicare-design";

type Role="patient"|"doctor"|"receptionist"|"admin"|"super_admin";
const workspaceFor=(role:Role):WorkspaceKey=>role==="admin"?"clinic-admin":role==="super_admin"?"super-admin":role;

export default function RoleWorkspaceShell({children}:{children:React.ReactNode}) {
 const router=useRouter();
 const [workspace,setWorkspace]=useState<WorkspaceKey|null>(null);
 useEffect(()=>{
  let active=true;
  fetch("/api/auth/me",{cache:"no-store"}).then(async response=>{
   const payload=await response.json();
   const role=payload.data?.role as Role|undefined;
   if(!response.ok||!role||!["patient","doctor","receptionist","admin","super_admin"].includes(role)){router.replace("/login");return;}
   if(active)setWorkspace(workspaceFor(role));
  }).catch(()=>router.replace("/login"));
  return ()=>{active=false;};
 },[router]);
 if(!workspace)return <div className="grid min-h-screen place-items-center bg-[#f7fafc] text-sm text-ink-600" role="status">Verifying your account…</div>;
 return <WorkspaceNavigation workspace={workspace}>{children}</WorkspaceNavigation>;
}
