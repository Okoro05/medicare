import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {query} from "@/lib/db";
import {assertSameOrigin,audit,currentUser,isAdmin} from "@/lib/security";
const schema=z.object({status:z.enum(["confirmed","checked_in","completed","cancelled","no_show"]),reason:z.string().max(500).optional()});
const transitions:Record<string,string[]>={pending:["confirmed","cancelled"],confirmed:["checked_in","cancelled","no_show"],checked_in:["completed","no_show"],completed:[],cancelled:[],no_show:[]};
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await assertSameOrigin())return NextResponse.json({success:false,error:"ORIGIN_NOT_ALLOWED"},{status:403});
 const user=await currentUser();if(!user||!isAdmin(user.role)&&user.role!=="receptionist")return NextResponse.json({success:false,error:"FORBIDDEN"},{status:user?403:401});
 const {id}=await params;const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({success:false,error:"INVALID_INPUT"},{status:400});
 const existing=await query<{status:string;patient_id:string}>("SELECT status,patient_id FROM appointments WHERE id=$1",[id]);
 if(!existing.rows[0])return NextResponse.json({success:false,error:"NOT_FOUND"},{status:404});
 if(!transitions[existing.rows[0].status]?.includes(parsed.data.status))return NextResponse.json({success:false,error:"INVALID_STATUS_TRANSITION"},{status:409});
 const {rows}=await query("UPDATE appointments SET status=$2,cancellation_reason=CASE WHEN $2='cancelled' THEN $3 ELSE cancellation_reason END WHERE id=$1 RETURNING id,status,booking_reference AS \"bookingReference\"",[id,parsed.data.status,parsed.data.reason??null]);
 await query(
  "INSERT INTO notifications(user_id,appointment_id,kind,title,body,idempotency_key) VALUES($1,$2,'appointment_status','Appointment status updated',$3,$4) ON CONFLICT(idempotency_key) DO NOTHING",
  [existing.rows[0].patient_id,id,"Your appointment "+rows[0].bookingReference+" is now "+parsed.data.status.replace("_"," ")+".","appointment:"+id+":status:"+parsed.data.status]
 );
 await audit(user.id,"APPOINTMENT_STATUS_CHANGED","appointment",id,{from:existing.rows[0].status,to:parsed.data.status});
 return NextResponse.json({success:true,data:rows[0]});
}