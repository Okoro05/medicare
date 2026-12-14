import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {query} from "@/lib/db";
import {assertSameOrigin,audit,currentUser,isAdmin} from "@/lib/security";
const schema=z.object({isActive:z.boolean()});
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await assertSameOrigin())return NextResponse.json({success:false,error:"ORIGIN_NOT_ALLOWED"},{status:403});
 const user=await currentUser();if(!user||!isAdmin(user.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:user?403:401});
 const {id}=await params;const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({success:false,error:"INVALID_INPUT"},{status:400});
 if(!parsed.data.isActive){
  const upcoming=await query("SELECT COUNT(*)::int AS count FROM appointments WHERE doctor_id=$1 AND appointment_date>=CURRENT_DATE AND status IN ('pending','confirmed','checked_in')",[id]);
  if(Number(upcoming.rows[0]?.count??0)>0)return NextResponse.json({success:false,error:"DOCTOR_HAS_UPCOMING_APPOINTMENTS"},{status:409});
 }
 const {rows}=await query("UPDATE doctors SET is_active=$2 WHERE id=$1 RETURNING id,is_active AS \"isActive\"",[id,parsed.data.isActive]);
 if(!rows[0])return NextResponse.json({success:false,error:"DOCTOR_NOT_FOUND"},{status:404});
 await audit(user.id,parsed.data.isActive?"DOCTOR_ACTIVATED":"DOCTOR_DEACTIVATED","doctor",id);
 return NextResponse.json({success:true,data:rows[0]});
}