import {NextResponse} from "next/server";
import {query} from "@/lib/db";
import {currentUser} from "@/lib/security";
export async function GET(){
 const user=await currentUser();if(!user)return NextResponse.json({success:false,error:"UNAUTHENTICATED"},{status:401});
 const [items,unread]=await Promise.all([
  query("SELECT id,kind,title,body,appointment_id AS \"appointmentId\",read_at AS \"readAt\",created_at AS \"createdAt\" FROM notifications WHERE user_id=$1 ORDER BY created_at DESC LIMIT 100",[user.id]),
  query("SELECT COUNT(*)::int AS count FROM notifications WHERE user_id=$1 AND read_at IS NULL",[user.id])
 ]);
 return NextResponse.json({success:true,data:{items:items.rows,unreadCount:unread.rows[0]?.count??0}});
}