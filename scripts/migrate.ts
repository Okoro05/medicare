import {readFile} from "node:fs/promises";
import {Pool} from "pg";
const url=process.env.DATABASE_URL;if(!url)throw new Error("DATABASE_URL is required.");
const pool=new Pool({connectionString:url,ssl:{rejectUnauthorized:true},max:1});
try{const sql=await readFile(new URL("../db/migrations/001_initial_postgres.sql",import.meta.url),"utf8");await pool.query(sql);console.log("MediCare PostgreSQL migration applied.");}finally{await pool.end();}