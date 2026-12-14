import {NextResponse} from "next/server";
import {query} from "@/lib/db";
import {currentUser,isStaff} from "@/lib/security";
export async function GET(){
 const user=await currentUser();if(!user||!isStaff(user.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:user?403:401});
 if(user.role==="doctor"&&!user.doctorId)return NextResponse.json({success:false,error:"DOCTOR_PROFILE_REQUIRED"},{status:403});
 const scope=user.role==="doctor"?"WHERE doctor_id=$1":"";
 const values=user.role==="doctor"?[user.doctorId]:[];
 const [stats,trend,recent]=await Promise.all([
  query(
   `SELECT
    COUNT(*) FILTER(WHERE appointment_date=CURRENT_DATE)::int AS today,
    COUNT(*) FILTER(WHERE status='pending')::int AS pending,
    COUNT(*) FILTER(WHERE status='confirmed' AND appointment_date>=CURRENT_DATE)::int AS upcoming,
    COUNT(*) FILTER(WHERE status='completed')::int AS completed,
    COUNT(DISTINCT patient_id)::int AS patients
    FROM appointments ${scope}`,values),
  query(
   `SELECT appointment_date::text AS day,COUNT(*)::int AS total
    FROM appointments ${scope} ${scope?"AND":"WHERE"} appointment_date>=CURRENT_DATE-6
    GROUP BY appointment_date ORDER BY appointment_date`,values),
  query(
   `SELECT a.id,a.booking_reference AS "bookingReference",a.appointment_date AS date,a.appointment_time AS time,a.status,a.reason,
      u.full_name AS "patientName",d.full_name AS "doctorName",dep.name AS department
    FROM appointments a JOIN users u ON u.id=a.patient_id JOIN doctors d ON d.id=a.doctor_id JOIN departments dep ON dep.id=a.department_id
    ${user.role==="doctor"?"WHERE a.doctor_id=$1":""}
    ORDER BY a.appointment_date DESC,a.appointment_time DESC LIMIT 8`,values)
 ]);
 const doctors=await query("SELECT COUNT(*)::int AS total FROM doctors WHERE is_active=true");
 const departments=await query("SELECT COUNT(*)::int AS total FROM departments WHERE is_active=true");
 return NextResponse.json({success:true,data:{...(stats.rows[0]??{}),trend:trend.rows,recent:recent.rows,doctors:doctors.rows[0]?.total??0,departments:departments.rows[0]?.total??0}});
}