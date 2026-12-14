import {NextResponse} from "next/server";
import {query} from "@/lib/db";
export async function GET(){const {rows}=await query("SELECT id,name,slug,description,icon FROM departments WHERE is_active=true ORDER BY name");return NextResponse.json({success:true,data:rows});}