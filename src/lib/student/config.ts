export type StudentConfig={url:string;publishableKey:string;secretKey:string;origin:string};
export function getStudentConfig(env:Record<string,string|undefined>):StudentConfig|null {
 if(env.NETLEARN_ENABLE_ACCOUNTS!=="true")return null;
 const url=env.SUPABASE_URL?.trim(),publishableKey=env.SUPABASE_PUBLISHABLE_KEY?.trim(),secretKey=env.SUPABASE_SECRET_KEY?.trim(),origin=env.NETLEARN_APP_ORIGIN?.trim();
 if(!url||!publishableKey||!secretKey||!origin||publishableKey===secretKey)return null;
 try{
  const u=new URL(url),o=new URL(origin);
  const local=(v:URL)=>v.protocol==="http:"&&["localhost","127.0.0.1"].includes(v.hostname);
  if((u.protocol!=="https:"&&!local(u))||(o.protocol!=="https:"&&!local(o))||u.username||u.password||o.username||o.password||u.pathname!=="/"||o.pathname!=="/"||u.search||u.hash||o.search||o.hash)return null;
  return {url:u.origin,publishableKey,secretKey,origin:o.origin};
 }catch{return null;}
}
