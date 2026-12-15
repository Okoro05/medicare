import {NextResponse} from "next/server";
import {query} from "@/lib/db";
import {currentUser,isSuperAdmin} from "@/lib/security";
export const runtime="nodejs";
export async function GET(){
 const user=await currentUser();
 if(!user||!isSuperAdmin(user.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:user?403:401});
 const [users,appointments,departments,doctors,audit,rateLimits]=await Promise.all([
  query("SELECT role,COUNT(*)::int AS total FROM users GROUP BY role ORDER BY role"),
  query("SELECT status,COUNT(*)::int AS total FROM appointments GROUP BY status ORDER BY status"),
  query("SELECT COUNT(*)::int AS total FROM departments"),
  query("SELECT COUNT(*)::int AS total,COUNT(*) FILTER(WHERE is_active)::int AS active FROM doctors"),
  query("SELECT id,action,entity_type,entity_id,created_at FROM audit_logs ORDER BY created_at DESC LIMIT 12"),
  query("SELECT COUNT(*)::int AS total FROM rate_limits")
 ]);
 return NextResponse.json({success:true,data:{users:users.rows,appointments:appointments.rows,departments:departments.rows[0]?.total??0,doctors:doctors.rows[0]??{total:0,active:0},recentAudit:audit.rows,rateLimitKeys:rateLimits.rows[0]?.total??0,generatedAt:new Date().toISOString()}},{headers:{"Cache-Control":"private, no-store"}});
}
