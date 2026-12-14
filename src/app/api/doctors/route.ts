import {NextRequest,NextResponse} from "next/server";
import {query} from "@/lib/db";
export async function GET(request:NextRequest){
 const department=request.nextUrl.searchParams.get("department");
 const search=request.nextUrl.searchParams.get("search");
 const values:unknown[]=[];const where=["d.is_active=true","dep.is_active=true"];
 if(department){values.push(department);where.push("dep.slug=$"+values.length);}
 if(search){values.push("%"+search.trim().slice(0,80)+"%");where.push("(d.full_name ILIKE $"+values.length+" OR d.specialization ILIKE $"+values.length+")");}
 const {rows}=await query("SELECT d.id,d.full_name AS name,d.specialization,d.bio,d.experience_years AS experienceYears,d.consultation_fee AS consultationFee,d.profile_image_url AS image,dep.name AS department,dep.slug AS departmentSlug FROM doctors d JOIN departments dep ON dep.id=d.department_id WHERE "+where.join(" AND ")+" ORDER BY d.full_name",values);
 return NextResponse.json({success:true,data:rows});
}