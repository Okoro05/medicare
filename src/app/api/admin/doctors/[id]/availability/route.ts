import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {db,query} from "@/lib/db";
import {assertSameOrigin,audit,currentUser,isAdmin,isStaff} from "@/lib/security";
const schema=z.object({availability:z.array(z.object({dayOfWeek:z.number().int().min(0).max(6),startTime:z.string().regex(/^\d{2}:\d{2}$/),endTime:z.string().regex(/^\d{2}:\d{2}$/),slotMinutes:z.number().int().min(10).max(120)})).max(7)}).refine(v=>v.availability.every(x=>x.startTime<x.endTime),{message:"Availability end time must be later than start time."});
export async function GET(_request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const user=await currentUser();if(!user||!isStaff(user.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:user?403:401});
 const {id}=await params;if(user.role==="doctor"&&user.doctorId!==id)return NextResponse.json({success:false,error:"FORBIDDEN"},{status:403});
 const {rows}=await query("SELECT id,day_of_week AS \"dayOfWeek\",start_time::text AS \"startTime\",end_time::text AS \"endTime\",slot_minutes AS \"slotMinutes\" FROM doctor_availability WHERE doctor_id=$1 AND is_active=true ORDER BY day_of_week,start_time",[id]);
 return NextResponse.json({success:true,data:rows});
}
export async function PUT(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await assertSameOrigin())return NextResponse.json({success:false,error:"ORIGIN_NOT_ALLOWED"},{status:403});
 const user=await currentUser();if(!user||!isAdmin(user.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:user?403:401});
 const {id}=await params;const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({success:false,error:"INVALID_INPUT"},{status:400});
 const doctor=await query("SELECT id FROM doctors WHERE id=$1",[id]);if(!doctor.rows[0])return NextResponse.json({success:false,error:"DOCTOR_NOT_FOUND"},{status:404});
 const client=await db.connect();
 try{
  await client.query("BEGIN");
  await client.query("DELETE FROM doctor_availability WHERE doctor_id=$1",[id]);
  for(const slot of parsed.data.availability)await client.query("INSERT INTO doctor_availability(doctor_id,day_of_week,start_time,end_time,slot_minutes) VALUES($1,$2,$3,$4,$5)",[id,slot.dayOfWeek,slot.startTime,slot.endTime,slot.slotMinutes]);
  await client.query("COMMIT");
  await audit(user.id,"DOCTOR_AVAILABILITY_UPDATED","doctor",id,{slots:parsed.data.availability.length});
  return NextResponse.json({success:true,data:{doctorId:id,slots:parsed.data.availability.length}});
 }catch{await client.query("ROLLBACK");return NextResponse.json({success:false,error:"AVAILABILITY_UPDATE_FAILED"},{status:500});}finally{client.release();}
}