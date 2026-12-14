import {NextRequest,NextResponse} from "next/server";
import {z} from "zod";
import {query} from "@/lib/db";
import {assertSameOrigin,audit,currentUser,isAdmin,isStaff} from "@/lib/security";
const schema=z.object({name:z.string().trim().min(2).max(120),description:z.string().max(1000).optional(),icon:z.string().max(40).default("activity")});
export async function GET(){const user=await currentUser();if(!user||!isStaff(user.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:user?403:401});const {rows}=await query("SELECT id,name,slug,description,icon,is_active AS \"isActive\" FROM departments ORDER BY name");return NextResponse.json({success:true,data:rows});}
export async function POST(request:NextRequest){
 if(!await assertSameOrigin())return NextResponse.json({success:false,error:"ORIGIN_NOT_ALLOWED"},{status:403});
 const user=await currentUser();if(!user||!isAdmin(user.role))return NextResponse.json({success:false,error:"FORBIDDEN"},{status:user?403:401});
 const parsed=schema.safeParse(await request.json().catch(()=>null));if(!parsed.success)return NextResponse.json({success:false,error:"INVALID_INPUT"},{status:400});
 const slug=parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
 try{const {rows}=await query("INSERT INTO departments(name,slug,description,icon) VALUES($1,$2,$3,$4) RETURNING id,name,slug",[parsed.data.name,slug,parsed.data.description??"",parsed.data.icon]);await audit(user.id,"DEPARTMENT_CREATED","department",rows[0].id);return NextResponse.json({success:true,data:rows[0]},{status:201});}
 catch{return NextResponse.json({success:false,error:"DEPARTMENT_ALREADY_EXISTS"},{status:409});}
}