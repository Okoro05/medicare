import {NextRequest,NextResponse} from "next/server";
import {query} from "@/lib/db";
import {currentUser,isAdmin} from "@/lib/security";
export async function GET(request:NextRequest){
 const user=await currentUser();if(!user||!["admin","super_admin","receptionist"].includes(user.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:user?403:401});
 const search=request.nextUrl.searchParams.get("search")?.trim().slice(0,80);
 const values:unknown[]=[];let where="";
 if(search){values.push("%"+search+"%");where="AND (full_name ILIKE $1 OR email ILIKE $1 OR phone ILIKE $1)";}
 const {rows}=await query(
  `SELECT u.id,u.full_name AS "fullName",u.email,u.phone,u.created_at AS "joinedAt",
    COUNT(a.id)::int AS "appointmentCount",
    MAX(a.appointment_date) AS "lastAppointment"
   FROM users u LEFT JOIN appointments a ON a.patient_id=u.id
   WHERE u.role='patient' ${where}
   GROUP BY u.id ORDER BY u.created_at DESC LIMIT 200`,values);
 return NextResponse.json({success:true,data:rows});
}