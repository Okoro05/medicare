import bcrypt from "bcryptjs";
import {Pool} from "pg";
async function main(){
 const {DATABASE_URL,ADMIN_NAME,ADMIN_EMAIL,ADMIN_PASSWORD}=process.env;
 if(!DATABASE_URL||!ADMIN_NAME||!ADMIN_EMAIL||!ADMIN_PASSWORD||ADMIN_PASSWORD.length<16)throw new Error("Set DATABASE_URL, ADMIN_NAME, ADMIN_EMAIL and an ADMIN_PASSWORD of at least 16 characters.");
 const hostname=new URL(DATABASE_URL).hostname;const ssl=hostname==="localhost"||hostname==="127.0.0.1"?false:{rejectUnauthorized:true};const pool=new Pool({connectionString:DATABASE_URL,ssl,max:1});
 try{
  const hash=await bcrypt.hash(ADMIN_PASSWORD,12);
  const {rows}=await pool.query(
   `INSERT INTO users(full_name,email,password_hash,role)
    VALUES($1,lower($2),$3,'super_admin')
    ON CONFLICT(email) DO UPDATE SET full_name=EXCLUDED.full_name,password_hash=EXCLUDED.password_hash,role='super_admin',is_active=true
    RETURNING id,email,role`,[ADMIN_NAME,ADMIN_EMAIL,hash]);
  console.log("Administrator provisioned:",rows[0].email,rows[0].role);
 }finally{await pool.end();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});