import {NextRequest,NextResponse} from "next/server";
import {timingSafeEqual} from "node:crypto";
import {query} from "@/lib/db";
export const runtime="nodejs";
export const dynamic="force-dynamic";
function authorized(request:NextRequest){
 const expected=process.env.CRON_SECRET;
 const provided=request.headers.get("authorization")?.replace(/^Bearer\s+/i,"")??"";
 if(!expected||!provided)return false;
 const a=Buffer.from(expected),b=Buffer.from(provided);
 return a.length===b.length&&timingSafeEqual(a,b);
}
export async function GET(request:NextRequest){
 if(!authorized(request))return NextResponse.json({success:false,error:"UNAUTHORIZED"},{status:401});
 const pruned=await query("DELETE FROM rate_limits WHERE window_started_at < now() - interval '48 hours' RETURNING rate_key");
 const tomorrow=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Lagos"}).format(new Date(Date.now()+24*60*60*1000));
 const result=await query(
  `INSERT INTO notifications(user_id,appointment_id,kind,title,body,idempotency_key)
   SELECT a.patient_id,a.id,'appointment_reminder','Appointment reminder',
          'Reminder: your confirmed appointment '||a.booking_reference||' is scheduled for tomorrow at '||to_char(a.appointment_time,'HH24:MI')||'.',
          'appointment:'||a.id::text||':reminder:24h'
   FROM appointments a
   WHERE a.appointment_date=$1 AND a.status='confirmed'
   ON CONFLICT(idempotency_key) DO NOTHING
   RETURNING id`,
  [tomorrow]
 );
 return NextResponse.json({success:true,data:{remindersCreated:result.rows.length,appointmentDate:tomorrow,rateLimitRowsPruned:pruned.rows.length}});
}