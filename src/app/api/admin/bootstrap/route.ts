import {NextRequest,NextResponse} from "next/server";
import {timingSafeEqual} from "node:crypto";
import bcrypt from "bcryptjs";
import {z} from "zod";
import {db} from "@/lib/db";
import {assertSameOrigin,clientIp,createSession,enforceRateLimit} from "@/lib/security";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const schema=z.object({token:z.string().min(32).max(200),fullName:z.string().trim().min(2).max(160),email:z.string().trim().email().max(254),password:z.string().min(16).max(128)});
function validToken(provided:string){
 const expected=process.env.ADMIN_BOOTSTRAP_TOKEN;
 const expiresAt=process.env.ADMIN_BOOTSTRAP_EXPIRES_AT;
 if(!expected||!expiresAt||Date.now()>Date.parse(expiresAt))return false;
 const a=Buffer.from(expected),b=Buffer.from(provided);
 return a.length===b.length&&timingSafeEqual(a,b);
}
export async function POST(request:NextRequest){
 if(!await assertSameOrigin())return NextResponse.json({success:false,error:"ORIGIN_NOT_ALLOWED"},{status:403});
 if(!await enforceRateLimit("admin-bootstrap:"+await clientIp(),5,900))return NextResponse.json({success:false,error:"RATE_LIMITED"},{status:429});
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success||!validToken(parsed.data?.token??""))return NextResponse.json({success:false,error:"SETUP_LINK_INVALID_OR_EXPIRED"},{status:403});
 const client=await db.connect();
 let userId:string|null=null;
 try{
  await client.query("BEGIN");
  await client.query("SELECT pg_advisory_xact_lock(hashtext('medicare-admin-bootstrap'))");
  const existing=await client.query("SELECT id FROM users WHERE role='admin' LIMIT 1");
  if(existing.rows[0]){await client.query("ROLLBACK");return NextResponse.json({success:false,error:"ADMIN_ALREADY_EXISTS"},{status:410});}
  const passwordHash=await bcrypt.hash(parsed.data.password,12);
  const created=await client.query(
   "INSERT INTO users(full_name,email,password_hash,role) VALUES($1,lower($2),$3,'admin') RETURNING id",
   [parsed.data.fullName,parsed.data.email,passwordHash]
  );
  userId=created.rows[0].id;
  await client.query(
   "INSERT INTO audit_logs(actor_user_id,action,entity_type,entity_id,metadata) VALUES($1,'ADMIN_BOOTSTRAPPED','user',$1,$2::jsonb)",
   [userId,JSON.stringify({email:parsed.data.email.toLowerCase(),method:"one_time_setup"})]
  );
  await client.query("COMMIT");
 }catch(error){
  await client.query("ROLLBACK");
  if((error as {code?:string}).code==="23505")return NextResponse.json({success:false,error:"EMAIL_ALREADY_IN_USE"},{status:409});
  return NextResponse.json({success:false,error:"ADMIN_SETUP_FAILED"},{status:500});
 }finally{client.release();}
 if(userId)await createSession(userId);
 return NextResponse.json({success:true});
}