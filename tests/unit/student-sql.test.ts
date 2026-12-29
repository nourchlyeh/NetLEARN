import {expect,it} from "vitest";
import {PGlite} from "@electric-sql/pglite";
import {readFile,mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";

it("executes PostgreSQL migration, denies unprivileged access, persists and cascades deletion (synthetic auth schema)",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"netlearn-pg-"));
 let db:PGlite|undefined;
 const a="123e4567-e89b-42d3-a456-426614174000",b="123e4567-e89b-42d3-a456-426614174001";
 try{
  db=new PGlite(dir);
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls; create schema auth; create table auth.users(id uuid primary key);");
  await db.exec(await readFile(new URL("../../supabase/migrations/202612290001_student_memory.sql",import.meta.url),"utf8"));
  await db.query("insert into auth.users(id) values ($1),($2)",[a,b]);
  await db.exec("set role service_role");
  const cas=async(id:string,revision:number,memory:unknown)=>(await db!.query<{ok:boolean}>("select public.netlearn_memory_cas($1,$2,$3::jsonb) as ok",[id,revision,JSON.stringify(memory)])).rows[0].ok;
  expect(await cas(a,0,{private:"A"})).toBe(true);
  expect(await cas(a,0,{private:"stale"})).toBe(false);
  expect(await cas(b,0,{private:"B"})).toBe(true);
  expect(await cas(a,1,{cleared:true})).toBe(true);
  expect(await cas(a,1,{private:"resurrect"})).toBe(false);
  const row=(await db.query<{memory:unknown;revision:number|string}>("select memory,revision from public.netlearn_student_memory where user_id=$1",[a])).rows[0];
  expect(row.memory).toEqual({cleared:true});expect(Number(row.revision)).toBe(2);
  for(const role of ["authenticated","anon"]){
   await db.exec("reset role; set role "+role);
   await expect(db.query("select * from public.netlearn_student_memory")).rejects.toThrow(/permission denied/);
   await expect(db.query("select public.netlearn_memory_cas($1,0,'{}'::jsonb)",[a])).rejects.toThrow(/permission denied/);
  }
  await db.exec("reset role");await db.close();db=undefined;
  db=new PGlite(dir);
  expect((await db.query("select memory from public.netlearn_student_memory where user_id=$1",[b])).rows[0]).toEqual({memory:{private:"B"}});
  await db.query("delete from auth.users where id=$1",[a]);
  expect((await db.query("select * from public.netlearn_student_memory where user_id=$1",[a])).rows).toHaveLength(0);
  expect((await db.query("select * from public.netlearn_student_memory where user_id=$1",[b])).rows).toHaveLength(1);
 }finally{if(db)await db.close();await rm(dir,{recursive:true,force:true});}
},30000);
