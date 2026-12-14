import {NextResponse} from "next/server";
import {currentUser} from "@/lib/security";
export async function GET(){const user=await currentUser();return NextResponse.json({success:Boolean(user),data:user?{id:user.id,fullName:user.fullName,email:user.email,role:user.role}:null},{status:user?200:401});}