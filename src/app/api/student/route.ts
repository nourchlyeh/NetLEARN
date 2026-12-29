import {getStudentConfig} from "@/lib/student/config";
import {verifiedAccount,studentService} from "@/lib/student/supabase-server";
import {createStudentHandlers,failure} from "@/lib/student/http";
export const runtime="nodejs";
export const dynamic="force-dynamic";
function handlers(){const config=getStudentConfig(process.env);return config?createStudentHandlers({origin:config.origin,getAccount:()=>verifiedAccount(config),service:studentService(config)}):null;}
export async function GET(){try{return await (handlers()?.GET()??failure(503,"Les comptes ne sont pas configurés."));}catch{return failure(503,"Les comptes sont indisponibles.");}}
export async function POST(request:Request){try{return await (handlers()?.POST(request)??failure(503,"Les comptes ne sont pas configurés."));}catch{return failure(503,"Les comptes sont indisponibles.");}}
