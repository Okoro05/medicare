import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/db";
import { clientIp, enforceRateLimit } from "@/lib/security";
export async function GET(request: NextRequest) {
  const ip = await clientIp();
  if (!await enforceRateLimit("public:doctors:" + ip, 90, 60)) return NextResponse.json({ success: false, error: "RATE_LIMITED" }, { status: 429, headers: { "Retry-After": "60" } });
  const department = request.nextUrl.searchParams.get("department")?.slice(0, 140);
  const search = request.nextUrl.searchParams.get("search")?.trim().slice(0, 80);
  const values: unknown[] = [];
  const where = ["d.is_active=true", "dep.is_active=true"];
  if (department) { values.push(department); where.push("dep.slug=$" + values.length); }
  if (search) { values.push("%" + search + "%"); where.push("(d.full_name ILIKE $" + values.length + " OR d.specialization ILIKE $" + values.length + ")"); }
  const { rows } = await query("SELECT d.id,d.full_name AS name,d.specialization,d.bio,d.experience_years AS experienceYears,d.consultation_fee AS consultationFee,d.profile_image_url AS image,dep.name AS department,dep.slug AS departmentSlug FROM doctors d JOIN departments dep ON dep.id=d.department_id WHERE " + where.join(" AND ") + " ORDER BY d.full_name", values);
  return NextResponse.json({ success: true, data: rows }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
