import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {query} from "@/lib/db";
import {assertSameOrigin,audit,currentUser} from "@/lib/security";

const schema=z.object({action:z.literal("cancel"),reason:z.string().trim().max(500).optional()});
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await assertSameOrigin())return NextResponse.json({success:false,error:"ORIGIN_NOT_ALLOWED"},{status:403});
 const user=await currentUser();if(!user)return NextResponse.json({success:false,error:"UNAUTHENTICATED"},{status:401});
 if(user.role!=="patient")return NextResponse.json({success:false,error:"FORBIDDEN"},{status:403});
 const {id}=await params;const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({success:false,error:"INVALID_INPUT"},{status:400});
 const {rows}=await query(
  `UPDATE appointments SET status='cancelled',cancellation_reason=$3
   WHERE id=$1 AND patient_id=$2 AND status IN ('pending','confirmed')
     AND (appointment_date + appointment_time) > now() + interval '24 hours'
   RETURNING id,booking_reference AS "bookingReference",status`,
  [id,user.id,parsed.data.reason??"Cancelled by patient"]);
 if(!rows[0])return NextResponse.json({success:false,error:"CANCELLATION_NOT_ALLOWED"},{status:409});
 await audit(user.id,"APPOINTMENT_CANCELLED","appointment",id);
 return NextResponse.json({success:true,data:rows[0]});
}