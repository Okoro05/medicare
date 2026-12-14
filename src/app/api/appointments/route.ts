import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {query} from "@/lib/db";
import {createAppointment} from "@/lib/appointments";
import {assertSameOrigin,clientIp,currentUser,enforceRateLimit} from "@/lib/security";

const schema=z.object({doctorId:z.string().uuid(),date:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>{const d=new Date(v+"T00:00:00.000Z");return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===v;}),time:z.string().regex(/^\d{2}:\d{2}$/),reason:z.string().trim().min(3).max(180),message:z.string().max(2000).optional()});
export async function GET(){
 const user=await currentUser();if(!user)return NextResponse.json({success:false,error:"UNAUTHENTICATED"},{status:401});
 if(user.role!=="patient")return NextResponse.json({success:false,error:"PATIENT_PORTAL_ONLY"},{status:403});
 const {rows}=await query(
  `SELECT a.id,a.booking_reference AS "bookingReference",a.appointment_date AS date,a.appointment_time AS time,a.reason,a.patient_message AS message,a.status,
          a.created_at AS "createdAt",a.doctor_id AS "doctorId",d.full_name AS "doctorName",d.specialization,dep.name AS department,
          COALESCE((SELECT json_agg(json_build_object('body',m.body,'createdAt',m.created_at) ORDER BY m.created_at DESC) FROM appointment_memos m WHERE m.appointment_id=a.id AND m.visibility='patient_visible'),'[]'::json) AS "patientMemos"
   FROM appointments a JOIN doctors d ON d.id=a.doctor_id JOIN departments dep ON dep.id=a.department_id
   WHERE a.patient_id=$1 ORDER BY a.appointment_date DESC,a.appointment_time DESC`,[user.id]);
 return NextResponse.json({success:true,data:rows});
}
export async function POST(request:NextRequest){
 if(!await assertSameOrigin())return NextResponse.json({success:false,error:"ORIGIN_NOT_ALLOWED"},{status:403});
 const user=await currentUser();if(!user)return NextResponse.json({success:false,error:"UNAUTHENTICATED"},{status:401});
 if(user.role!=="patient")return NextResponse.json({success:false,error:"PATIENT_PORTAL_ONLY"},{status:403});
 const ip=await clientIp();if(!await enforceRateLimit("booking:patient:"+user.id,5,3600)||!await enforceRateLimit("booking:ip:"+ip,120,3600))return NextResponse.json({success:false,error:"RATE_LIMITED"},{status:429});
 const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({success:false,error:"INVALID_INPUT"},{status:400});
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Lagos"}).format(new Date());
 if(parsed.data.date<today)return NextResponse.json({success:false,error:"DATE_IN_PAST"},{status:400});
 const localTime=new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Lagos",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date());
 if(parsed.data.date===today&&parsed.data.time<=localTime)return NextResponse.json({success:false,error:"TIME_IN_PAST"},{status:400});
 try{
  const result=await createAppointment({patientId:user.id,doctorId:parsed.data.doctorId,date:parsed.data.date,time:parsed.data.time,reason:parsed.data.reason,message:parsed.data.message??""});
  return NextResponse.json({success:true,data:result},{status:201});
 }catch(error){
  const code=(error as Error).message;
  if(code==="SLOT_ALREADY_BOOKED")return NextResponse.json({success:false,error:"SLOT_ALREADY_BOOKED"},{status:409});
  if(code==="DOCTOR_UNAVAILABLE"||code==="INVALID_APPOINTMENT_SLOT")return NextResponse.json({success:false,error:code},{status:400});
  return NextResponse.json({success:false,error:"BOOKING_FAILED"},{status:500});
 }
}