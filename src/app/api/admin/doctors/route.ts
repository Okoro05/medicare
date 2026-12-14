import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {db,query} from "@/lib/db";
import {assertSameOrigin,audit,currentUser,isAdmin,isStaff} from "@/lib/security";
const schema=z.object({fullName:z.string().trim().min(2).max(160),departmentId:z.string().uuid(),specialization:z.string().trim().min(2).max(160),email:z.string().email().optional().or(z.literal("")),phone:z.string().max(32).optional(),bio:z.string().max(3000).optional(),experienceYears:z.number().int().min(0).max(70).default(0),consultationFee:z.number().min(0).max(100000000).default(0)});
export async function GET(){
 const user=await currentUser();if(!user||!isStaff(user.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:user?403:401});
 const {rows}=await query("SELECT d.id,d.full_name AS \"fullName\",d.specialization,d.email,d.phone,d.experience_years AS \"experienceYears\",d.consultation_fee AS \"consultationFee\",d.is_active AS \"isActive\",dep.name AS department,dep.id AS \"departmentId\" FROM doctors d JOIN departments dep ON dep.id=d.department_id ORDER BY d.full_name");
 return NextResponse.json({success:true,data:rows});
}
export async function POST(request:NextRequest){
 if(!await assertSameOrigin())return NextResponse.json({success:false,error:"ORIGIN_NOT_ALLOWED"},{status:403});
 const user=await currentUser();if(!user||!isAdmin(user.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:user?403:401});
 const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({success:false,error:"INVALID_INPUT"},{status:400});
 const client=await db.connect();
 try{
  await client.query("BEGIN");
  const d=await client.query("INSERT INTO doctors(full_name,department_id,specialization,email,phone,bio,experience_years,consultation_fee) VALUES($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id",[parsed.data.fullName,parsed.data.departmentId,parsed.data.specialization,parsed.data.email||null,parsed.data.phone??null,parsed.data.bio??"",parsed.data.experienceYears,parsed.data.consultationFee]);
  for(let day=1;day<=5;day++)await client.query("INSERT INTO doctor_availability(doctor_id,day_of_week,start_time,end_time,slot_minutes) VALUES($1,$2,'09:00','17:00',30)",[d.rows[0].id,day]);
  await client.query("COMMIT");await audit(user.id,"DOCTOR_CREATED","doctor",d.rows[0].id);
  return NextResponse.json({success:true,data:{id:d.rows[0].id}},{status:201});
 }catch(error){await client.query("ROLLBACK");return NextResponse.json({success:false,error:"DOCTOR_CREATE_FAILED"},{status:500});}finally{client.release();}
}