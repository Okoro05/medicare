import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import bcrypt from "bcryptjs";
import {query} from "@/lib/db";
import {assertSameOrigin,audit,currentUser,isAdmin} from "@/lib/security";

const schema=z.object({
 fullName:z.string().trim().min(2).max(160),
 email:z.string().trim().email().max(255),
 phone:z.string().trim().max(32).optional(),
 password:z.string().min(12).max(128)
});

export async function GET(){
 const user=await currentUser();
 if(!user||!isAdmin(user.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:user?403:401});
 const {rows}=await query(
  `SELECT id,full_name AS "fullName",email,phone,is_active AS "isActive",created_at AS "createdAt"
   FROM users WHERE role='receptionist' ORDER BY created_at DESC LIMIT 200`
 );
 return NextResponse.json({success:true,data:rows});
}

export async function POST(request:NextRequest){
 if(!await assertSameOrigin())return NextResponse.json({success:false,error:"ORIGIN_NOT_ALLOWED"},{status:403});
 const actor=await currentUser();
 if(!actor||!isAdmin(actor.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:actor?403:401});
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({success:false,error:"INVALID_INPUT"},{status:400});
 try{
  const passwordHash=await bcrypt.hash(parsed.data.password,12);
  const {rows}=await query(
   "INSERT INTO users(full_name,email,phone,password_hash,role) VALUES($1,lower($2),$3,$4,'receptionist') RETURNING id,full_name AS \"fullName\",email,phone,is_active AS \"isActive\",created_at AS \"createdAt\"",
   [parsed.data.fullName,parsed.data.email,parsed.data.phone||null,passwordHash]
  );
  await audit(actor.id,"RECEPTIONIST_CREATED","user",rows[0].id);
  return NextResponse.json({success:true,data:rows[0]},{status:201});
 }catch(error){
  if((error as {code?:string}).code==="23505")return NextResponse.json({success:false,error:"EMAIL_ALREADY_IN_USE"},{status:409});
  return NextResponse.json({success:false,error:"STAFF_CREATE_FAILED"},{status:500});
 }
}
