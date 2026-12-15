import bcrypt from "bcryptjs";
import {Pool} from "pg";
async function main(){
 const {DATABASE_URL,SUPER_ADMIN_NAME,SUPER_ADMIN_EMAIL,SUPER_ADMIN_PASSWORD}=process.env;
 if(!DATABASE_URL||!SUPER_ADMIN_NAME||!SUPER_ADMIN_EMAIL||!SUPER_ADMIN_PASSWORD||SUPER_ADMIN_PASSWORD.length<20)throw new Error("Set DATABASE_URL, SUPER_ADMIN_NAME, SUPER_ADMIN_EMAIL and a SUPER_ADMIN_PASSWORD of at least 20 characters through a secure operator environment.");
 const url=new URL(DATABASE_URL);const ssl=["localhost","127.0.0.1"].includes(url.hostname)?false:{rejectUnauthorized:true};
 const pool=new Pool({connectionString:url.toString(),ssl,max:1});
 try{
  const hash=await bcrypt.hash(SUPER_ADMIN_PASSWORD,12);
  const client=await pool.connect();
  try{
   await client.query("BEGIN");
   const created=await client.query("INSERT INTO users(full_name,email,password_hash,role) VALUES($1,lower($2),$3,'super_admin') ON CONFLICT(email) DO NOTHING RETURNING id,email,role",[SUPER_ADMIN_NAME,SUPER_ADMIN_EMAIL,hash]);
   if(!created.rowCount)throw new Error("Email already exists. Refusing to elevate or overwrite an existing account; use a separately reviewed account migration.");
   await client.query("INSERT INTO audit_logs(actor_user_id,action,entity_type,entity_id,metadata) VALUES($1,'SUPER_ADMIN_PROVISIONED','user',$1,$2::jsonb)",[created.rows[0].id,JSON.stringify({method:"operator_cli"})]);
   await client.query("COMMIT");
   console.log("Super Admin provisioned:",created.rows[0].email);
  }catch(error){await client.query("ROLLBACK");throw error;}finally{client.release();}
 }finally{await pool.end();}
}
main().catch(error=>{console.error("Super Admin provisioning failed:",error instanceof Error?error.message:"Unknown error");process.exitCode=1;});
