import {readFile} from "node:fs/promises";
import {join} from "node:path";
import {Pool} from "pg";
async function main(){
 const url=process.env.DATABASE_URL;if(!url)throw new Error("DATABASE_URL is required.");
 const pool=new Pool({connectionString:url,ssl:process.env.CI?false:{rejectUnauthorized:true},max:1});
 try{const sql=await readFile(join(process.cwd(),"db/migrations/001_initial_postgres.sql"),"utf8");await pool.query(sql);console.log("MediCare PostgreSQL migration applied.");}
 finally{await pool.end();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});