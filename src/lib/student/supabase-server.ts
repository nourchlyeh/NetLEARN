import "server-only";
import {createServerClient} from "@supabase/ssr";
import {createClient} from "@supabase/supabase-js";
import {cookies} from "next/headers";
import type {StudentConfig} from "./config";
import {emptyMemory,type StudentIdentity,type StudentMemory} from "./model";
import {createStudentMemoryService,type StudentMemoryStore} from "./service";
export async function authClient(config:StudentConfig){
 const jar=await cookies();
 return createServerClient(config.url,config.publishableKey,{
  cookieOptions:{httpOnly:true,secure:config.origin.startsWith("https:"),sameSite:"lax",path:"/"},
  cookies:{getAll:()=>jar.getAll(),setAll:values=>{for(const {name,value,options} of values)jar.set(name,value,options);}}
 });
}
export async function verifiedAccount(config:StudentConfig){
 const auth=await authClient(config);
 const {data,error}=await auth.auth.getUser();
 if(error){if(error.name==="AuthSessionMissingError"||error.status===401||error.status===403)return null;throw new Error("Authentication unavailable");}
 const user=data.user;
 return user?{identity:{subject:user.id},email:user.email??""}:null;
}
function userId(identity:StudentIdentity){
 if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identity.subject))throw new Error("Invalid verified subject");
 return identity.subject;
}
export function studentService(config:StudentConfig){
 // Dedicated privileged client, never inherits a user token or reaches client-side code.
 const db=createClient(config.url,config.secretKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
 const store:StudentMemoryStore={
  async read(identity){
   const {data,error}=await db.from("netlearn_student_memory").select("revision,memory").eq("user_id",userId(identity)).maybeSingle();
   if(error)throw new Error("Memory unavailable");
   if(!data)return {revision:0,memory:emptyMemory()};
   if(!Number.isSafeInteger(data.revision)||data.revision<1||!data.memory||typeof data.memory!=="object")throw new Error("Invalid memory record");
   return {revision:data.revision,memory:data.memory as StudentMemory};
  },
  async compareAndSet(identity,expectedRevision,memory){
   const {data,error}=await db.rpc("netlearn_memory_cas",{p_user_id:userId(identity),p_expected_revision:expectedRevision,p_memory:memory});
   if(error||typeof data!=="boolean")throw new Error("Memory unavailable");
   return data;
  }
 };
 return createStudentMemoryService(store);
}
