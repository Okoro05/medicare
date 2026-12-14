import {NextRequest,NextResponse} from "next/server";
import {query} from "@/lib/db";
import {currentUser,isStaff} from "@/lib/security";
export async function GET(request:NextRequest){
 const user=await currentUser();if(!user||!isStaff(user.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:user?403:401});
 const status=request.nextUrl.searchParams.get("status");const search=request.nextUrl.searchParams.get("search")?.trim().slice(0,80);
 const conditions:string[]=[];const values:unknown[]=[];
 if(user.role==="doctor"){values.push(user.doctorId);conditions.push("a.doctor_id=$"+values.length);}
 if(status&&["pending","confirmed","checked_in","completed","cancelled","no_show"].includes(status)){values.push(status);conditions.push("a.status=$"+values.length);}
 if(search){values.push("%"+search+"%");conditions.push("(u.full_name ILIKE $"+values.length+" OR a.booking_reference ILIKE $"+values.length+" OR d.full_name ILIKE $"+values.length+")");}
 const where=conditions.length?"WHERE "+conditions.join(" AND "):"";
 const {rows}=await query(
  `SELECT a.id,a.booking_reference AS "bookingReference",a.appointment_date AS date,a.appointment_time AS time,a.reason,a.patient_message AS "patientMessage",a.status,a.created_at AS "createdAt",
   u.full_name AS "patientName",u.email AS "patientEmail",u.phone AS "patientPhone",d.id AS "doctorId",d.full_name AS "doctorName",d.specialization,dep.name AS department
   FROM appointments a JOIN users u ON u.id=a.patient_id JOIN doctors d ON d.id=a.doctor_id JOIN departments dep ON dep.id=a.department_id
   ${where} ORDER BY a.appointment_date DESC,a.appointment_time DESC LIMIT 250`,values);
 return NextResponse.json({success:true,data:rows});
}