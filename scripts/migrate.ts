import {readdir,readFile} from "node:fs/promises";
import {join} from "node:path";
import {Pool} from "pg";
async function main(){
 const url=process.env.DATABASE_URL;if(!url)throw new Error("DATABASE_URL is required.");
 const databaseUrl=new URL(url);const sslMode=databaseUrl.searchParams.get("sslmode")?.toLowerCase();if(sslMode&&["prefer","require","verify-ca"].includes(sslMode))databaseUrl.searchParams.set("sslmode","verify-full");const hostname=databaseUrl.hostname;const ssl=["localhost","127.0.0.1","database","postgres"].includes(hostname)?false:{rejectUnauthorized:true};const pool=new Pool({connectionString:databaseUrl.toString(),ssl,max:1});
 try{
  await pool.query("CREATE TABLE IF NOT EXISTS schema_migrations (version varchar(120) PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
  const directory=join(process.cwd(),"db/migrations");
  const files=(await readdir(directory)).filter(name=>name.endsWith(".sql")).sort();
  for(const file of files){
   const version=file.replace(/\.sql$/,"");
   const applied=await pool.query("SELECT 1 FROM schema_migrations WHERE version=$1",[version]);
   if(applied.rowCount)continue;
   const client=await pool.connect();
   try{
    await client.query("BEGIN");
    const sql=await readFile(join(directory,file),"utf8");
    await client.query(sql);
    await client.query("INSERT INTO schema_migrations(version) VALUES($1) ON CONFLICT DO NOTHING",[version]);
    await client.query("COMMIT");
    console.log("Applied migration:",version);
   }catch(error){await client.query("ROLLBACK");throw error;}
   finally{client.release();}
  }
  console.log("Database migrations are current.");
 }finally{await pool.end();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});