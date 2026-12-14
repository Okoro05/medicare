import {Pool} from "pg";
async function main(){
 const url=process.env.DATABASE_URL;if(!url)throw new Error("DATABASE_URL is required.");
 const hostname=new URL(url).hostname;const ssl=hostname==="localhost"||hostname==="127.0.0.1"?false:{rejectUnauthorized:true};const pool=new Pool({connectionString:url,ssl,max:1});
 try{
  const departments=await pool.query("SELECT COUNT(*)::int AS count FROM departments");
  const required=await pool.query("SELECT COUNT(*)::int AS count FROM information_schema.tables WHERE table_schema='public' AND table_name = ANY($1::text[])",[["users","departments","doctors","doctor_availability","appointments","appointment_memos","sessions","rate_limits","audit_logs","notifications","schema_migrations"]]);
  const unique=await pool.query("SELECT COUNT(*)::int AS count FROM pg_indexes WHERE schemaname='public' AND indexname='appointments_active_slot_unique'");
  if(departments.rows[0].count!==8)throw new Error("Expected eight seeded departments.");
  if(required.rows[0].count!==11)throw new Error("One or more required tables are missing.");
  if(unique.rows[0].count!==1)throw new Error("Active appointment slot uniqueness constraint is missing.");
  console.log("Database verification passed: departments, identity, appointments, memos, sessions, rate limits, notifications, audit and slot uniqueness.");
 }finally{await pool.end();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});