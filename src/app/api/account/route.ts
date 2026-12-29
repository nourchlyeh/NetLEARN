import {z} from "zod";
import {getStudentConfig} from "@/lib/student/config";
import {authClient,verifiedAccount} from "@/lib/student/supabase-server";
import {boundedJson,failure,json,sameOrigin} from "@/lib/student/http";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const credentials=z.object({email:z.email().max(254),password:z.string().min(8).max(128)});
const action=z.discriminatedUnion("type",[
 credentials.extend({type:z.literal("signIn")}).strict(),
 credentials.extend({type:z.literal("signUp")}).strict(),
 z.object({type:z.literal("signOut")}).strict()
]);
export async function GET(){
 const config=getStudentConfig(process.env);if(!config)return json({configured:false,account:null});
 try{const a=await verifiedAccount(config);return json({configured:true,account:a?{id:a.identity.subject,email:a.email}:null});}
 catch{return failure(503,"L’authentification est indisponible.");}
}
export async function POST(request:Request){
 const config=getStudentConfig(process.env);if(!config)return failure(503,"Les comptes ne sont pas configurés.");
 if(!sameOrigin(request,config.origin))return failure(403,"Origine non autorisée.");
 let value:unknown;try{value=await boundedJson(request,4096);}catch{return failure(400,"Requête invalide.");}
 const parsed=action.safeParse(value);if(!parsed.success)return failure(400,"Vérifie l’adresse e-mail et le mot de passe (8 caractères minimum).");
 try{
  const client=await authClient(config),a=parsed.data;
  if(a.type==="signOut"){const {error}=await client.auth.signOut({scope:"local"});if(error)return failure(503,"Déconnexion indisponible. Réessaie.");return json({ok:true});}
  if(a.type==="signIn"){const {error}=await client.auth.signInWithPassword({email:a.email,password:a.password});if(error)return failure(401,"Connexion impossible. Vérifie tes identifiants et la confirmation de ton e-mail.");return json({ok:true});}
  const {data,error}=await client.auth.signUp({email:a.email,password:a.password,options:{emailRedirectTo:config.origin+"/auth/callback"}});
  if(error)return failure(400,"Création du compte impossible. Vérifie tes informations ou réessaie plus tard.");
  return json({ok:true,confirmationRequired:!data.session});
 }catch{return failure(503,"L’authentification est indisponible.");}
}
