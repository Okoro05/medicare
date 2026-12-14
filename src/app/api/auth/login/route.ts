import { NextRequest,NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import {z} from "zod";
import {query} from "@/lib/db";
import {assertSameOrigin,audit,clientIp,createSession,enforceRateLimit} from "@/lib/security";

const schema=z.object({email:z.string().email(),password:z.string().min(1).max(128)});
export async function POST(request:NextRequest) {
 if(!await assertSameOrigin()) return NextResponse.json({success:false,error:"ORIGIN_NOT_ALLOWED"},{status:403});
 const ip=await clientIp(); if(!await enforceRateLimit("login:"+ip,10,900)) return NextResponse.json({success:false,error:"RATE_LIMITED"},{status:429});
 const parsed=schema.safeParse(await request.json().catch(()=>null)); if(!parsed.success) return NextResponse.json({success:false,error:"INVALID_INPUT"},{status:400});
 const {rows}=await query<{id:string;password_hash:string;role:string;is_active:boolean}>("SELECT id,password_hash,role,is_active FROM users WHERE email=$1",[parsed.data.email.toLowerCase()]);
 const user=rows[0];
 if(!user||!user.is_active||!await bcrypt.compare(parsed.data.password,user.password_hash)) {
  await audit(user?.id??null,"LOGIN_FAILED","user",user?.id??null,{ip});
  return NextResponse.json({success:false,error:"INVALID_CREDENTIALS"},{status:401});
 }
 await createSession(user.id); await audit(user.id,"LOGIN_SUCCESS","user",user.id);
 return NextResponse.json({success:true,data:{role:user.role}});
}