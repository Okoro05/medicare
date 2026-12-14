import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {query} from "@/lib/db";
import {assertSameOrigin,audit,currentUser,isAdmin} from "@/lib/security";

const schema=z.object({isActive:z.boolean()});
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 if(!await assertSameOrigin())return NextResponse.json({success:false,error:"ORIGIN_NOT_ALLOWED"},{status:403});
 const actor=await currentUser();
 if(!actor||!isAdmin(actor.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:actor?403:401});
 const {id}=await params;
 if(id===actor.id)return NextResponse.json({success:false,error:"CANNOT_CHANGE_OWN_ACCOUNT"},{status:409});
 const parsed=schema.safeParse(await request.json().catch(()=>null));
 if(!parsed.success)return NextResponse.json({success:false,error:"INVALID_INPUT"},{status:400});
 const {rows}=await query(
  "UPDATE users SET is_active=$2,updated_at=now() WHERE id=$1 AND role='receptionist' RETURNING id,is_active AS \"isActive\"",
  [id,parsed.data.isActive]
 );
 if(!rows[0])return NextResponse.json({success:false,error:"STAFF_NOT_FOUND"},{status:404});
 await audit(actor.id,parsed.data.isActive?"RECEPTIONIST_ACTIVATED":"RECEPTIONIST_DEACTIVATED","user",id);
 return NextResponse.json({success:true,data:rows[0]});
}
