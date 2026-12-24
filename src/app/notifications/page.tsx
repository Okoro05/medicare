"use client";
import {useEffect,useMemo,useState} from "react";

type Notice={id:string;kind:string;title:string;body:string;appointmentId:string|null;readAt:string|null;createdAt:string};
export default function NotificationsPage(){
 const [items,setItems]=useState<Notice[]>([]);
 const [unreadCount,setUnreadCount]=useState(0);
 const [filter,setFilter]=useState<"all"|"unread">("all");
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");

 async function load(){
  setLoading(true);setError("");
  try{
   const r=await fetch("/api/notifications",{cache:"no-store"});
   if(r.status===401){window.location.assign("/login");return;}
   const v=await r.json();
   if(!r.ok||!v.success)throw new Error("Notifications could not be loaded.");
   setItems(v.data.items??[]);setUnreadCount(v.data.unreadCount??0);
  }catch(e){setError(e instanceof Error?e.message:"Notifications could not be loaded.");}
  finally{setLoading(false);}
 }
 useEffect(()=>{void load();},[]);
 const visible=useMemo(()=>filter==="unread"?items.filter(n=>!n.readAt):items,[items,filter]);
 async function markRead(id:string){
  setError("");
  const r=await fetch("/api/notifications/"+id,{method:"PATCH"});
  const v=await r.json();
  if(!v.success){setError("Could not update this notification. Please try again.");return;}
  setItems(prev=>prev.map(n=>n.id===id?{...n,readAt:new Date().toISOString()}:n));
  setUnreadCount(n=>Math.max(0,n-1));
 }
 async function markAllRead(){
  const unread=items.filter(n=>!n.readAt);
  if(!unread.length||busy)return;
  setBusy(true);setError("");
  const results=await Promise.all(unread.map(n=>fetch("/api/notifications/"+n.id,{method:"PATCH"}).then(r=>r.json()).catch(()=>({success:false}))));
  const failed=results.filter(r=>!r.success).length;
  if(failed){setError(failed+" notification"+(failed===1?"":"s")+" could not be marked as read. Refresh and try again.");}
  await load();setBusy(false);
 }
 return <div className="mx-auto w-full max-w-5xl space-y-6">
  <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
   <div><p className="text-xs font-bold uppercase tracking-[.16em] text-accent-700">Updates</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">Notifications</h1><p className="mt-2 text-sm text-ink-600">Appointment updates and important activity from your care team.</p></div>
   <span className="inline-flex self-start rounded-full border border-accent-100 bg-accent-50 px-3 py-1.5 text-xs font-semibold text-accent-800">{unreadCount} unread</span>
  </header>
  <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3">
   <button onClick={()=>setFilter("all")} aria-pressed={filter==="all"} className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${filter==="all"?"border-accent-700 bg-accent-700 text-white":"border-slate-200 bg-white text-ink-600 hover:border-accent-400"}`}>All</button>
   <button onClick={()=>setFilter("unread")} aria-pressed={filter==="unread"} className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${filter==="unread"?"border-accent-700 bg-accent-700 text-white":"border-slate-200 bg-white text-ink-600 hover:border-accent-400"}`}>Unread</button>
   <span className="flex-1"/>
   <button onClick={()=>void load()} disabled={loading} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-ink-600 hover:bg-slate-50 disabled:opacity-50">↻ Refresh</button>
   {unreadCount>0&&<button onClick={()=>void markAllRead()} disabled={busy} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-ink-700 hover:bg-slate-50 disabled:opacity-50">{busy?"Updating…":"Mark all read"}</button>}
  </div>
  {error&&<div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><span>{error}</span><button onClick={()=>void load()} className="font-semibold underline">Retry</button></div>}
  {loading?<div role="status" className="space-y-3"><div className="surface h-24 animate-pulse bg-slate-100"/><div className="surface h-24 animate-pulse bg-slate-100"/>Loading notifications…</div>
   :visible.length===0?<section className="surface px-5 py-14 text-center"><span aria-hidden="true" className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-accent-50 text-2xl text-accent-700">✓</span><h2 className="mt-4 text-lg font-semibold text-ink-900">You are all caught up</h2><p className="mt-2 text-sm text-ink-500">{filter==="unread"?"There are no unread notifications.":"New notifications will appear here."}</p></section>
   :<div className="space-y-3">{visible.map(n=><article key={n.id} className={`surface flex items-start gap-4 p-5 ${!n.readAt?"border-l-4 border-l-accent-700":""}`}>
     <span aria-hidden="true" className={`mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-xl ${!n.readAt?"bg-accent-50 text-accent-700":"bg-slate-100 text-slate-500"}`}>✦</span>
     <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold text-ink-900">{n.title}</h2>{!n.readAt&&<span className="rounded-full bg-accent-50 px-2 py-0.5 text-[10px] font-semibold text-accent-800">New</span>}</div>
      <p className="mt-1 text-sm leading-6 text-ink-600">{n.body}</p><time className="mt-2 block text-xs text-ink-400" dateTime={n.createdAt}>{new Date(n.createdAt).toLocaleString("en-NG")}</time>
      {!n.readAt&&<button onClick={()=>void markRead(n.id)} className="mt-3 text-xs font-semibold text-accent-800 hover:underline">Mark as read</button>}
     </div>
    </article>)}</div>}
 </div>;
}
