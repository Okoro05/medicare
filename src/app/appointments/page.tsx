"use client";
import Link from "next/link";
import { useEffect,useMemo,useState } from "react";
import { useRouter } from "next/navigation";

type Item={id:string;bookingReference:string;date:string;time:string;reason:string;status:string;doctorId:string;doctorName:string;specialization:string;department:string;patientMemos:{body:string;createdAt:string}[]};
const todayInLagos=()=>new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Lagos"}).format(new Date());
const dateLabel=(value:string)=>new Intl.DateTimeFormat("en-NG",{weekday:"short",day:"numeric",month:"short",year:"numeric"}).format(new Date(value.slice(0,10)+"T12:00:00"));
const timeLabel=(value:string)=>{const [h,m]=value.slice(0,5).split(":").map(Number);return Number.isFinite(h)&&Number.isFinite(m)?`${h%12||12}:${String(m).padStart(2,"0")} ${h>=12?"PM":"AM"}`:value;};
const statusStyle=(status:string)=>status==="completed"?"bg-emerald-50 text-emerald-800 border-emerald-200":status==="cancelled"?"bg-slate-100 text-slate-600 border-slate-200":status==="no_show"?"bg-red-50 text-red-800 border-red-200":status==="pending"?"bg-amber-50 text-amber-800 border-amber-200":"bg-sky-50 text-sky-800 border-sky-200";

export default function AppointmentsPage(){
 const router=useRouter();
 const [items,setItems]=useState<Item[]>([]);
 const [view,setView]=useState<"upcoming"|"history">("upcoming");
 const [filter,setFilter]=useState("all");
 const [booked,setBooked]=useState("");
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const [expanded,setExpanded]=useState("");
 const [rescheduleId,setRescheduleId]=useState("");
 const [newDate,setNewDate]=useState("");
 const [newTime,setNewTime]=useState("");
 const [slots,setSlots]=useState<string[]>([]);
 const [saving,setSaving]=useState(false);
 const today=todayInLagos();

 async function load(){
  setLoading(true);setError("");
  try{
   const r=await fetch("/api/appointments",{cache:"no-store"});
   if(r.status===401){router.replace("/login?next=/appointments");return;}
   const v=await r.json();
   if(!r.ok||!v.success)throw new Error("We could not load your appointments. Please try again.");
   setItems(v.data??[]);
  }catch(e){setError(e instanceof Error?e.message:"We could not load your appointments.");}
  finally{setLoading(false);}
 }
 useEffect(()=>{
  const params=new URLSearchParams(window.location.search);
  setBooked(params.get("booked")??"");
  setView(params.get("view")==="history"?"history":"upcoming");
  void load();
 },[]);
 const visible=useMemo(()=>{
  const source=items.filter(a=>view==="upcoming"
   ?["pending","confirmed","checked_in"].includes(a.status)&&a.date.slice(0,10)>=today
   :!["pending","confirmed","checked_in"].includes(a.status)||a.date.slice(0,10)<today);
  const filtered=filter==="all"?source:source.filter(a=>a.status===filter);
  return [...filtered].sort((a,b)=>view==="upcoming"
   ?(a.date.slice(0,10)+a.time).localeCompare(b.date.slice(0,10)+b.time)
   :(b.date.slice(0,10)+b.time).localeCompare(a.date.slice(0,10)+a.time));
 },[items,view,filter,today]);

 function changeView(next:"upcoming"|"history"){
  setView(next);setFilter("all");
  router.replace(next==="history"?"/appointments?view=history":"/appointments");
 }
 async function cancel(id:string){
  if(!window.confirm("Cancel this appointment?"))return;
  setError("");
  const r=await fetch("/api/appointments/"+id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"cancel"})});
  const v=await r.json();
  if(!v.success){setError("This appointment can only be cancelled more than 24 hours before the visit.");return;}
  await load();
 }
 async function startReschedule(a:Item){
  setError("");setRescheduleId(a.id);setNewDate(a.date.slice(0,10));setNewTime("");setSlots([]);
  const r=await fetch("/api/availability?doctorId="+encodeURIComponent(a.doctorId)+"&date="+a.date.slice(0,10));
  const v=await r.json();setSlots(v.data??[]);
 }
 async function loadSlots(date:string){
  setNewDate(date);setNewTime("");setSlots([]);
  const item=items.find(x=>x.id===rescheduleId);if(!item?.doctorId||!date)return;
  const r=await fetch("/api/availability?doctorId="+encodeURIComponent(item.doctorId)+"&date="+date);
  const v=await r.json();setSlots(v.data??[]);
 }
 async function saveReschedule(){
  if(!rescheduleId||!newDate||!newTime)return;
  setSaving(true);setError("");
  const r=await fetch("/api/appointments/"+rescheduleId,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"reschedule",date:newDate,time:newTime})});
  const v=await r.json();setSaving(false);
  if(!v.success){setError(v.error==="SLOT_ALREADY_BOOKED"?"That time was just booked. Choose another slot.":v.error==="RESCHEDULE_NOT_ALLOWED"?"Appointments can only be rescheduled more than 24 hours before the visit.":"That time is no longer available.");return;}
  setRescheduleId("");setNewDate("");setNewTime("");await load();
 }

 return <div className="mx-auto w-full max-w-7xl space-y-6">
  <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
   <div><p className="text-xs font-bold uppercase tracking-[.16em] text-accent-700">Patient workspace</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-ink-900 sm:text-3xl">{view==="history"?"Appointment history":"Upcoming appointments"}</h1><p className="mt-2 text-sm text-ink-600">{view==="history"?"Review completed and past appointments.":"Keep track of your scheduled visits and requests."}</p></div>
   <Link href="/book" className="btn btn-primary self-start sm:self-auto">＋ Book an appointment</Link>
  </header>
  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200">
   <div className="flex gap-5"><button onClick={()=>changeView("upcoming")} aria-pressed={view==="upcoming"} className={`border-b-2 px-1 pb-3 text-sm font-semibold ${view==="upcoming"?"border-accent-700 text-accent-800":"border-transparent text-ink-500 hover:text-ink-800"}`}>Upcoming</button><button onClick={()=>changeView("history")} aria-pressed={view==="history"} className={`border-b-2 px-1 pb-3 text-sm font-semibold ${view==="history"?"border-accent-700 text-accent-800":"border-transparent text-ink-500 hover:text-ink-800"}`}>History</button></div>
   {view==="history"&&<div className="mb-2 flex flex-wrap gap-2">{["all","completed","cancelled","no_show"].map(s=><button key={s} onClick={()=>setFilter(s)} aria-pressed={filter===s} className={`rounded-full border px-3 py-1.5 text-xs font-semibold capitalize transition ${filter===s?"border-accent-700 bg-accent-50 text-accent-800":"border-slate-200 bg-white text-ink-600 hover:border-accent-400"}`}>{s==="all"?"All":s.replace("_"," ")}</button>)}</div>}
  </div>
  {booked&&<div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">Your booking request was received. Reference: <strong>{booked}</strong>. The care team will confirm it.</div>}
  {error&&<div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><span>{error}</span><button onClick={()=>void load()} className="font-semibold underline">Try again</button></div>}
  {loading?<div role="status" className="space-y-3"><div className="surface h-36 animate-pulse bg-slate-100"/><div className="surface h-36 animate-pulse bg-slate-100"/>Loading appointments…</div>
  :visible.length===0?<section className="surface px-5 py-14 text-center"><span aria-hidden="true" className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-accent-50 text-2xl text-accent-700">▤</span><h2 className="mt-4 text-lg font-semibold text-ink-900">{view==="history"?"No past appointments":"No upcoming appointments"}</h2><p className="mt-2 text-sm text-ink-500">{view==="history"?"Your completed and past visits will appear here.":"Book your next visit with a doctor at your clinic."}</p>{view==="upcoming"&&<Link href="/book" className="btn btn-primary mt-5">Book an appointment</Link>}</section>
  :<div className="space-y-4">{visible.map(a=><article key={a.id} className="surface p-5 sm:p-6">
   <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
    <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><span className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize ${statusStyle(a.status)}`}>{a.status.replaceAll("_"," ")}</span><span className="text-xs text-ink-500">{a.bookingReference}</span></div>
     <h2 className="mt-3 text-lg font-semibold text-ink-900">{dateLabel(a.date)} · {timeLabel(a.time)}</h2><p className="mt-1 text-sm text-ink-600">{a.doctorName} · {a.specialization}</p><p className="mt-1 text-xs text-ink-500">{a.department}</p>
    </div>
    <div className="flex flex-wrap gap-2">{view==="upcoming"&&["pending","confirmed"].includes(a.status)&&<><button onClick={()=>void startReschedule(a)} className="btn btn-quiet btn-sm">Reschedule</button><button onClick={()=>void cancel(a.id)} className="btn btn-quiet btn-sm text-red-700">Cancel</button></>}<button onClick={()=>setExpanded(expanded===a.id?"":a.id)} aria-expanded={expanded===a.id} className="btn btn-secondary btn-sm">{expanded===a.id?"Hide details":"Details"}</button></div>
   </div>
   {expanded===a.id&&<div className="mt-5 border-t border-slate-100 pt-4"><dl className="grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-xs text-ink-500">Booking reference</dt><dd className="mt-1 font-medium text-ink-800">{a.bookingReference}</dd></div><div><dt className="text-xs text-ink-500">Reason for visit</dt><dd className="mt-1 font-medium text-ink-800">{a.reason}</dd></div></dl>{a.patientMemos?.length>0&&<div className="mt-4 rounded-xl bg-sky-50 p-4"><p className="text-xs font-semibold text-sky-900">Notes from your care team</p>{a.patientMemos.map((m,i)=><p key={i} className="mt-2 whitespace-pre-wrap text-sm leading-6 text-sky-800">{m.body}</p>)}</div>}</div>}
   {rescheduleId===a.id&&<div className="mt-5 border-t border-slate-100 pt-4"><h3 className="text-sm font-semibold text-ink-900">Choose a new appointment time</h3><label className="mt-3 block max-w-xs text-xs font-medium text-ink-600">New date<input type="date" min={today} value={newDate} onChange={e=>void loadSlots(e.target.value)} className="field mt-1"/></label><div className="mt-3 flex flex-wrap gap-2">{slots.map(s=><button type="button" key={s} onClick={()=>setNewTime(s)} aria-pressed={newTime===s} className={`rounded-lg border px-3 py-2 text-sm ${newTime===s?"border-accent-700 bg-accent-700 text-white":"border-slate-200 hover:border-accent-400"}`}>{s}</button>)}</div>{newDate&&slots.length===0&&<p className="mt-2 text-xs text-ink-500">No open times for this date. Select another day.</p>}<div className="mt-4 flex flex-wrap gap-2"><button disabled={!newTime||saving} onClick={()=>void saveReschedule()} className="btn btn-primary disabled:opacity-50">{saving?"Saving…":"Save new time"}</button><button onClick={()=>setRescheduleId("")} className="btn btn-quiet">Close</button></div></div>}
  </article>)}</div>}
 </div>;
}
