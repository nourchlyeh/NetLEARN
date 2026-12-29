import {z} from "zod";
import {MemoryError,createStudentMemoryService} from "./service";
import type {StudentIdentity} from "./model";
const headers={"Cache-Control":"private, no-store, max-age=0","X-Content-Type-Options":"nosniff","Vary":"Cookie"};
export const json=(value:unknown,status=200)=>Response.json(value,{status,headers});
export const failure=(status:number,message:string)=>json({message},status);
export function sameOrigin(request:Request,origin:string){return request.headers.get("origin")===origin;}
export async function boundedJson(request:Request,limit=110000):Promise<unknown>{
 if(request.headers.get("content-type")?.split(";")[0].trim().toLowerCase()!=="application/json"||!request.body||Number(request.headers.get("content-length")??0)>limit)throw new Error("Invalid JSON");
 const reader=request.body.getReader(),decoder=new TextDecoder();let size=0,text="";
 try{for(;;){const part=await reader.read();if(part.done)break;size+=part.value.length;if(size>limit)throw new Error("Oversize");text+=decoder.decode(part.value,{stream:true});}return JSON.parse(text+decoder.decode());}
 finally{await reader.cancel().catch(()=>{});reader.releaseLock();}
}
const mutationSchema=z.object({expectedSubject:z.string().min(1).max(200),expectedRevision:z.number().int().min(0).max(Number.MAX_SAFE_INTEGER-1),action:z.unknown()}).strict();
type Account={identity:StudentIdentity;email:string};
export function createStudentHandlers(deps:{origin:string;getAccount:()=>Promise<Account|null>;service:ReturnType<typeof createStudentMemoryService>}){
 const unavailable=()=>failure(503,"Ton espace étudiant est temporairement indisponible.");
 return {
  async GET(){
   try{const account=await deps.getAccount();if(!account)return failure(401,"Connecte-toi pour accéder à ton espace.");
    const data=await deps.service.read(account.identity);return json({account:{id:account.identity.subject,email:account.email},...data});
   }catch{return unavailable();}
  },
  async POST(request:Request){
   if(!sameOrigin(request,deps.origin))return failure(403,"Origine non autorisée.");
   try{
    const account=await deps.getAccount();if(!account)return failure(401,"Connecte-toi pour accéder à ton espace.");
    let value:unknown;try{value=await boundedJson(request);}catch{return failure(400,"Requête invalide ou trop volumineuse.");}
    const parsed=mutationSchema.safeParse(value);if(!parsed.success)return failure(400,"Requête invalide.");
    if(parsed.data.expectedSubject!==account.identity.subject)return failure(409,"Le compte a changé. Recharge la page.");
    const data=await deps.service.mutate(account.identity,parsed.data.expectedRevision,parsed.data.action);
    return json({account:{id:account.identity.subject,email:account.email},...data});
   }catch(error){
    if(error instanceof MemoryError)return failure(error.code==="conflict"?409:error.code==="consent_required"?403:error.code==="unauthenticated"?401:400,error.code==="conflict"?"Ton historique a changé. Recharge et réessaie.":error.code==="consent_required"?"Active la sauvegarde dans ton espace étudiant.":"Requête invalide.");
    return unavailable();
   }
  }
 };
}
