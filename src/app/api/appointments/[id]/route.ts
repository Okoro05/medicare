import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {query} from "@/lib/db";
import {rescheduleAppointment} from "@/lib/appointments";
import {assertSameOrigin,audit,currentUser} from "@/lib/security";

const schema=z.discriminatedUnion("action",[
 z.object({action:z.literal("cancel"),reason:z.string().trim().max(500).optional()}),
 z.object({action:z.literal("reschedule"),date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>{const d=new Date(v+"T00:00:00.000Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;}),time:z.string().regex(/^\d{2}:\d{2}$/)})
]);
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await assertSameOrigin())return NextResponse.json({success:false,error:"ORIGIN_NOT_ALLOWED"},{status:403});
 const user=await currentUser();if(!user)return NextResponse.json({success:false,error:"UNAUTHENTICATED"},{status:401});
 if(user.role!=="patient")return NextResponse.json({success:false,error:"FORBIDDEN"},{status:403});
 const {id}=await params;const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({success:false,error:"INVALID_INPUT"},{status:400});
 if(parsed.data.action==="cancel"){
  const {rows}=await query(
   `UPDATE appointments SET status='cancelled',cancellation_reason=$3
    WHERE id=$1 AND patient_id=$2 AND status IN ('pending','confirmed')
      AND ((appointment_date + appointment_time) AT TIME ZONE 'Africa/Lagos') > now() + interval '24 hours'
    RETURNING id,booking_reference AS "bookingReference",status,doctor_id AS "doctorId"`,
   [id,user.id,parsed.data.reason??"Cancelled by patient"]);
  if(!rows[0])return NextResponse.json({success:false,error:"CANCELLATION_NOT_ALLOWED"},{status:409});
  await query(
   `INSERT INTO notifications(user_id,appointment_id,kind,title,body,idempotency_key)
    SELECT d.user_id,$1,'appointment_cancelled','Appointment cancelled',$2,'appointment:'||$1::text||':doctor-cancelled'
    FROM doctors d WHERE d.id=$3 AND d.user_id IS NOT NULL
    ON CONFLICT(idempotency_key) DO NOTHING`,
   [id,"An appointment "+rows[0].bookingReference+" has been cancelled by the patient.",rows[0].doctorId]
  );
  await query(
   `INSERT INTO notifications(user_id,appointment_id,kind,title,body,idempotency_key)
    SELECT u.id,$1,'appointment_cancelled','Appointment cancelled',$2,'appointment:'||$1::text||':staff-cancelled:'||u.id::text
    FROM users u WHERE u.is_active=true AND u.role IN ('admin','super_admin','receptionist')
    ON CONFLICT(idempotency_key) DO NOTHING`,
   [id,"Appointment "+rows[0].bookingReference+" was cancelled by the patient."]
  );
  await audit(user.id,"APPOINTMENT_CANCELLED","appointment",id);
  return NextResponse.json({success:true,data:rows[0]});
 }
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Lagos"}).format(new Date());
 if(parsed.data.date<today)return NextResponse.json({success:false,error:"DATE_IN_PAST"},{status:400});\n const localTime=new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Lagos",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date());\n if(parsed.data.date===today&&parsed.data.time<=localTime)return NextResponse.json({success:false,error:"TIME_IN_PAST"},{status:400});
 try{
  const result=await rescheduleAppointment({id,patientId:user.id,date:parsed.data.date,time:parsed.data.time});
  await query(
   "INSERT INTO notifications(user_id,appointment_id,kind,title,body,idempotency_key) VALUES($1,$2,'appointment_rescheduled','Reschedule request received',$3,$4) ON CONFLICT(idempotency_key) DO NOTHING",
   [user.id,id,"Your request to move appointment "+result.booking_reference+" to "+parsed.data.date+" at "+parsed.data.time+" has been received and is waiting for confirmation.","appointment:"+id+":reschedule:"+parsed.data.date+":"+parsed.data.time]
  );
  await query(
   `INSERT INTO notifications(user_id,appointment_id,kind,title,body,idempotency_key)
    SELECT u.id,$1,'reschedule_request','Reschedule request',$2,'appointment:'||$1::text||':staff-reschedule:'||u.id::text||':'||$3
    FROM users u WHERE u.is_active=true AND u.role IN ('admin','super_admin','receptionist')
    ON CONFLICT(idempotency_key) DO NOTHING`,
   [id,"Appointment "+result.booking_reference+" has been rescheduled and needs reconfirmation.",parsed.data.date+":"+parsed.data.time]
  );
  await audit(user.id,"APPOINTMENT_RESCHEDULED","appointment",id,{date:parsed.data.date,time:parsed.data.time});
  return NextResponse.json({success:true,data:result});
 }catch(error){
  const code=(error as Error).message;
  if(code==="SLOT_ALREADY_BOOKED")return NextResponse.json({success:false,error:code},{status:409});
  if(code==="RESCHEDULE_NOT_ALLOWED")return NextResponse.json({success:false,error:code},{status:409});
  if(code==="INVALID_APPOINTMENT_SLOT")return NextResponse.json({success:false,error:code},{status:400});
  return NextResponse.json({success:false,error:"RESCHEDULE_FAILED"},{status:500});
 }
}