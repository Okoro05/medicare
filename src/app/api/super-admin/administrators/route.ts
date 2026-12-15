import {NextRequest,NextResponse} from "next/server";
import bcrypt from "bcryptjs";
import {z} from "zod";
import {query} from "@/lib/db";
import {audit,currentUser,isSuperAdmin,assertSameOrigin,enforceRateLimit,clientIp} from "@/lib/security";
const schema=z.object({fullName:z.string().trim().min(2).max(160),email:z.string().trim().email().max(255),password:z.string().min(16).max(128)});
export const runtime="nodejs";
export async function GET(){
 const actor=await currentUser();
 if(!actor||!isSuperAdmin(actor.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:actor?403:401});
 const result=await query("SELECT id,full_name AS \"fullName\",email,role,is_active AS \"isActive\",created_at AS \"createdAt\" FROM users WHERE role IN ('admin','super_admin') ORDER BY role,created_at");
 return NextResponse.json({success:true,data:result.rows},{headers:{"Cache-Control":"private, no-store"}});
}
export async function POST(request:NextRequest){
 const actor=await currentUser();
 if(!actor||!isSuperAdmin(actor.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:actor?403:401});
 if(!await assertSameOrigin())return NextResponse.json({success:false,error:"ORIGIN_NOT_ALLOWED"},{status:403});
 if(!await enforceRateLimit("super-admin-create-admin:"+actor.id+":"+await clientIp(),10,3600))return NextResponse.json({success:false,error:"RATE_LIMITED"},{status:429,headers:{"Retry-After":"3600"}});
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({success:false,error:"INVALID_INPUT"},{status:400});
 const hash=await bcrypt.hash(parsed.data.password,12);
 try{
  const created=await query("INSERT INTO users(full_name,email,password_hash,role) VALUES($1,lower($2),$3,'admin') RETURNING id,full_name AS \"fullName\",email,role,is_active AS \"isActive\"",[parsed.data.fullName,parsed.data.email,hash]);
  await audit(actor.id,"ADMIN_ACCOUNT_CREATED","user",created.rows[0].id);
  return NextResponse.json({success:true,data:created.rows[0]},{status:201});
 }catch(error){if((error as {code?:string}).code==="23505")return NextResponse.json({success:false,error:"EMAIL_ALREADY_IN_USE"},{status:409});throw error;}
}
