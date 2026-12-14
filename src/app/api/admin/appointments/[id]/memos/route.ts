import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {db,query} from "@/lib/db";
import {assertSameOrigin,currentUser,isStaff} from "@/lib/security";
const schema=z.object({body:z.string().trim().min(1).max(5000),visibility:z.enum(["staff_only","patient_visible"]).default("staff_only")});

export async function GET(_request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const user=await currentUser();
 if(!user||!isStaff(user.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:user?403:401});
 const {id}=await params;
 const {rows}=await query(
  `SELECT m.id,m.body,m.visibility,m.created_at AS "createdAt",u.full_name AS author
   FROM appointment_memos m JOIN users u ON u.id=m.author_id
   JOIN appointments a ON a.id=m.appointment_id
   WHERE m.appointment_id=$1 AND ($2 <> 'doctor' OR a.doctor_id=$3)
   ORDER BY m.created_at DESC`,[id,user.role,user.doctorId]);
 return NextResponse.json({success:true,data:rows});
}

export async function POST(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await assertSameOrigin())return NextResponse.json({success:false,error:"ORIGIN_NOT_ALLOWED"},{status:403});
 const user=await currentUser();
 if(!user||!isStaff(user.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:user?403:401});
 const {id}=await params;
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({success:false,error:"INVALID_INPUT"},{status:400});
 const client=await db.connect();
 try{
  await client.query("BEGIN");
  const exists=await client.query(
   "SELECT id FROM appointments WHERE id=$1 AND ($2 <> 'doctor' OR doctor_id=$3) FOR UPDATE",
   [id,user.role,user.doctorId]
  );
  if(!exists.rows[0]){await client.query("ROLLBACK");return NextResponse.json({success:false,error:"NOT_FOUND"},{status:404});}
  const {rows}=await client.query(
   "INSERT INTO appointment_memos(appointment_id,author_id,body,visibility) VALUES($1,$2,$3,$4) RETURNING id,body,visibility,created_at AS \"createdAt\"",
   [id,user.id,parsed.data.body,parsed.data.visibility]
  );
  if(parsed.data.visibility==="patient_visible"){
   await client.query(
    `INSERT INTO notifications(user_id,appointment_id,kind,title,body,idempotency_key)
     SELECT patient_id,$1,'appointment_memo','New appointment note',$2,'appointment:'||$1::text||':memo:'||$3
     FROM appointments WHERE id=$1
     ON CONFLICT(idempotency_key) DO NOTHING`,
    [id,"A new note has been added to your appointment.",rows[0].id]
   );
  }
  await client.query(
   "INSERT INTO audit_logs(actor_user_id,action,entity_type,entity_id,metadata) VALUES($1,'APPOINTMENT_MEMO_ADDED','appointment',$2,$3::jsonb)",
   [user.id,id,JSON.stringify({visibility:parsed.data.visibility,memoId:rows[0].id})]
  );
  await client.query("COMMIT");
  return NextResponse.json({success:true,data:rows[0]},{status:201});
 }catch{
  await client.query("ROLLBACK");
  return NextResponse.json({success:false,error:"MEMO_SAVE_FAILED"},{status:500});
 }finally{client.release();}
}
