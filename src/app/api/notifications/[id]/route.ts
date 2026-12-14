import {NextResponse} from "next/server";
import {query} from "@/lib/db";
import {assertSameOrigin,currentUser} from "@/lib/security";
export async function PATCH(_request:Request,{params}:{params:Promise<{id:string}>}){
 if(!await assertSameOrigin())return NextResponse.json({success:false,error:"ORIGIN_NOT_ALLOWED"},{status:403});
 const user=await currentUser();if(!user)return NextResponse.json({success:false,error:"UNAUTHENTICATED"},{status:401});
 const {id}=await params;
 const {rows}=await query("UPDATE notifications SET read_at=COALESCE(read_at,now()) WHERE id=$1 AND user_id=$2 RETURNING id,read_at AS \"readAt\"",[id,user.id]);
 if(!rows[0])return NextResponse.json({success:false,error:"NOT_FOUND"},{status:404});
 return NextResponse.json({success:true,data:rows[0]});
}