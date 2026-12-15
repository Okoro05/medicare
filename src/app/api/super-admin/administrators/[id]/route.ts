import {NextRequest,NextResponse} from "next/server";
import {query} from "@/lib/db";
import {audit,currentUser,isSuperAdmin,assertSameOrigin} from "@/lib/security";
export const runtime="nodejs";
export async function PATCH(request:NextRequest,{params}:{params:Promise<{id:string}>}){
 const actor=await currentUser();
 if(!actor||!isSuperAdmin(actor.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:actor?403:401});
 if(!await assertSameOrigin())return NextResponse.json({success:false,error:"ORIGIN_NOT_ALLOWED"},{status:403});
 const {id}=await params;
 const body=await request.json().catch(()=>null);
 if(typeof body?.isActive!=="boolean")return NextResponse.json({success:false,error:"INVALID_INPUT"},{status:400});
 const target=await query("SELECT id,role FROM users WHERE id=$1",[id]);
 if(!target.rows[0]||target.rows[0].role!=="admin")return NextResponse.json({success:false,error:"ADMIN_NOT_FOUND"},{status:404});
 if(id===actor.id)return NextResponse.json({success:false,error:"CANNOT_CHANGE_OWN_STATUS"},{status:409});
 await query("UPDATE users SET is_active=$1,updated_at=now() WHERE id=$2",[body.isActive,id]);
 await audit(actor.id,body.isActive?"ADMIN_ACTIVATED":"ADMIN_DEACTIVATED","user",id);
 return NextResponse.json({success:true});
}
