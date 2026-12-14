import {NextRequest,NextResponse} from "next/server";
import {query} from "@/lib/db";
import {currentUser,isAdmin} from "@/lib/security";

const validDate=(v:string|null)=>Boolean(v&&/^\\d{4}-\\d{2}-\\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+"T00:00:00Z"))&&new Date(v+"T00:00:00Z").toISOString().slice(0,10)===v);
export async function GET(request:NextRequest){
 const user=await currentUser();
 if(!user||!isAdmin(user.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:user?403:401});
 const params=request.nextUrl.searchParams;
 const today=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Lagos"}).format(new Date());
 const defaultFrom=new Date(Date.now()-29*86400000).toISOString().slice(0,10);
 const from=params.get("from")??defaultFrom;
 const to=params.get("to")??today;
 if(!validDate(from)||!validDate(to)||from>to)return NextResponse.json({success:false,error:"INVALID_DATE_RANGE"},{status:400});
 if((Date.parse(to+"T00:00:00Z")-Date.parse(from+"T00:00:00Z"))/86400000>365)return NextResponse.json({success:false,error:"DATE_RANGE_TOO_LARGE"},{status:400});
 const [summary,statuses,daily,departments,doctors,newPatients]=await Promise.all([
  query(`SELECT COUNT(*)::int AS total,
    COUNT(*) FILTER(WHERE status='pending')::int AS pending,
    COUNT(*) FILTER(WHERE status='confirmed')::int AS confirmed,
    COUNT(*) FILTER(WHERE status='checked_in')::int AS checkedIn,
    COUNT(*) FILTER(WHERE status='completed')::int AS completed,
    COUNT(*) FILTER(WHERE status='cancelled')::int AS cancelled,
    COUNT(*) FILTER(WHERE status='no_show')::int AS noShow
    FROM appointments WHERE appointment_date BETWEEN $1::date AND $2::date`,[from,to]),
  query(`SELECT status,COUNT(*)::int AS total FROM appointments WHERE appointment_date BETWEEN $1::date AND $2::date GROUP BY status ORDER BY total DESC`,[from,to]),
  query(`SELECT appointment_date::text AS day,COUNT(*)::int AS total FROM appointments WHERE appointment_date BETWEEN $1::date AND $2::date GROUP BY appointment_date ORDER BY appointment_date`,[from,to]),
  query(`SELECT dep.name,COUNT(a.id)::int AS total FROM appointments a JOIN departments dep ON dep.id=a.department_id WHERE a.appointment_date BETWEEN $1::date AND $2::date GROUP BY dep.id ORDER BY total DESC LIMIT 8`,[from,to]),
  query(`SELECT d.full_name AS "doctorName",COUNT(a.id)::int AS total,COUNT(*) FILTER(WHERE a.status='completed')::int AS completed FROM appointments a JOIN doctors d ON d.id=a.doctor_id WHERE a.appointment_date BETWEEN $1::date AND $2::date GROUP BY d.id ORDER BY total DESC LIMIT 8`,[from,to]),
  query(`SELECT COUNT(*)::int AS total FROM users WHERE role='patient' AND created_at >= $1::date AND created_at < ($2::date + interval '1 day')`,[from,to])
 ]);
 return NextResponse.json({success:true,data:{from,to,summary:summary.rows[0],statuses:statuses.rows,daily:daily.rows,departments:departments.rows,doctors:doctors.rows,newPatients:newPatients.rows[0]?.total??0}});
}
