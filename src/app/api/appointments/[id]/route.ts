import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {query} from "@/lib/db";
import {rescheduleAppointment} from "@/lib/appointments";
import {assertSameOrigin,audit,currentUser} from "@/lib/security";

const schema=z.discriminatedUnion("action",[
 z.object({action:z.literal("cancel"),reason:z.string().trim().max(500).optional()}),
 z.object({action:z.literal("reschedule"),date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/),time:z.string().regex(/^\d{2}:\d{2}$/)})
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
    RETURNING id,booking_reference AS "bookingReference",status`,
   [id,user.id,parsed.data.reason??"Cancelled by patient"]);
  if(!rows[0])return NextResponse.json({success:false,error:"CANCELLATION_NOT_ALLOWED"},{status:409});
  await audit(user.id,"APPOINTMENT_CANCELLED","appointment",id);
  return NextResponse.json({success:true,data:rows[0]});
 }
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Lagos"}).format(new Date());
 if(parsed.data.date<today)return NextResponse.json({success:false,error:"DATE_IN_PAST"},{status:400});
 try{
  const result=await rescheduleAppointment({id,patientId:user.id,date:parsed.data.date,time:parsed.data.time});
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