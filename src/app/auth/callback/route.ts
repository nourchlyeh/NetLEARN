import {getStudentConfig} from "@/lib/student/config";
import {authClient} from "@/lib/student/supabase-server";
import {failure} from "@/lib/student/http";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const config=getStudentConfig(process.env);if(!config)return failure(503,"Les comptes ne sont pas configurés.");
 const code=new URL(request.url).searchParams.get("code");let result="failed";
 if(code&&code.length<=2048){try{const client=await authClient(config);const {error}=await client.auth.exchangeCodeForSession(code);if(!error)result="confirmed";}catch{/* no raw provider error */}}
 return new Response(null,{status:303,headers:{Location:config.origin+"/account?confirmation="+result,"Cache-Control":"private, no-store","Referrer-Policy":"no-referrer"}});
}
