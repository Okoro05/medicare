import {NextRequest,NextResponse} from "next/server";
import {query} from "@/lib/db";
import {currentUser,isAdmin} from "@/lib/security";
export async function GET(request:NextRequest){
 const user=await currentUser();if(!user||!isAdmin(user.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:user?403:401});
 const {rows}=await query(
  `SELECT a.id,a.action,a.entity_type AS "entityType",a.entity_id AS "entityId",a.metadata,a.created_at AS "createdAt",u.full_name AS actor
   FROM audit_logs a LEFT JOIN users u ON u.id=a.actor_user_id
   ORDER BY a.created_at DESC LIMIT 200`);
 return NextResponse.json({success:true,data:rows});
}