import {describe,it,expect} from "vitest";
import {getStudentConfig} from "../../src/lib/student/config";
import {createStudentHandlers} from "../../src/lib/student/http";
import {createStudentMemoryService,type StudentMemoryStore} from "../../src/lib/student/service";
import {emptyMemory,type VersionedMemory} from "../../src/lib/student/model";
const origin="https://netlearn.example";
const alice={identity:{subject:"alice"},email:"alice@example.test"},bob={identity:{subject:"bob"},email:"bob@example.test"};
function fixture(){
 let account:typeof alice|null=alice;
 const rows=new Map<string,VersionedMemory>();
 const store:StudentMemoryStore={async read(id){return structuredClone(rows.get(id.subject)??{revision:0,memory:emptyMemory()});},async compareAndSet(id,revision,memory){if((rows.get(id.subject)?.revision??0)!==revision)return false;rows.set(id.subject,structuredClone({revision:revision+1,memory}));return true;}};
 const handlers=createStudentHandlers({origin,getAccount:async()=>account,service:createStudentMemoryService(store)});
 return {...handlers,setAccount:(a:typeof alice|null)=>{account=a;}};
}
const pref={type:"preferences",preferences:{language:"darija",saveConversations:true,saveLearning:false}};
const req=(body:unknown,from=origin,extra:Record<string,string>={})=>new Request(origin+"/api/student",{method:"POST",headers:{Origin:from,"Content-Type":"application/json",...extra},body:JSON.stringify(body)});
describe("student endpoint boundary",()=>{
 it("fails closed when accounts are disabled, config missing, mismatched or insecure",()=>{
  const base={NETLEARN_ENABLE_ACCOUNTS:"true",SUPABASE_URL:"https://example.supabase.co",SUPABASE_PUBLISHABLE_KEY:"publishable",SUPABASE_SECRET_KEY:"secret",NETLEARN_APP_ORIGIN:origin};
  expect(getStudentConfig(base)).toMatchObject({origin,url:"https://example.supabase.co"});
  expect(getStudentConfig({...base,NETLEARN_ENABLE_ACCOUNTS:"false"})).toBeNull();
  expect(getStudentConfig({...base,SUPABASE_SECRET_KEY:""})).toBeNull();
  expect(getStudentConfig({...base,SUPABASE_SECRET_KEY:"publishable"})).toBeNull();
  expect(getStudentConfig({...base,NETLEARN_APP_ORIGIN:"http://example.com"})).toBeNull();
  expect(getStudentConfig({...base,NETLEARN_APP_ORIGIN:origin+"/path"})).toBeNull();
  expect(getStudentConfig({...base,NETLEARN_APP_ORIGIN:"http://localhost:3000"})).not.toBeNull();
 });
 it("returns no-cache responses and requires auth each request",async()=>{
  const f=fixture();const res=await f.GET();expect(res.status).toBe(200);expect(res.headers.get("cache-control")).toContain("no-store");expect((await res.json()).account.id).toBe("alice");
  f.setAccount(null);expect((await f.GET()).status).toBe(401);expect((await f.POST(req({expectedSubject:"alice",expectedRevision:0,action:pref}))).status).toBe(401);
 });
 it("rejects cross-origin, wrong content type, invalid body and oversize requests",async()=>{
  const f=fixture();const data={expectedSubject:"alice",expectedRevision:0,action:pref};
  expect((await f.POST(req(data,"https://attacker.example"))).status).toBe(403);
  expect((await f.POST(new Request(origin,{method:"POST",body:JSON.stringify(data)}))).status).toBe(403);
  expect((await f.POST(req(data,origin,{"Content-Type":"text/plain"}))).status).toBe(400);
  expect((await f.POST(req({text:"a".repeat(120000)}))).status).toBe(400);
  expect((await f.POST(req({...data,userId:"bob"}))).status).toBe(400);
 });
 it("refuses mutation from stale account page after another user signs in",async()=>{
  const f=fixture();const data={expectedSubject:"alice",expectedRevision:0,action:pref};
  expect((await f.POST(req(data))).status).toBe(200);
  f.setAccount(bob);expect((await f.POST(req(data))).status).toBe(409);
  expect((await (await f.GET()).json()).memory).toEqual(emptyMemory());
  expect((await f.POST(req({...data,expectedSubject:"bob"}))).status).toBe(200);
  f.setAccount(alice);expect((await (await f.GET()).json()).revision).toBe(1);
 });
 it("reports conflict on a stale revision and consent denial with no raw errors",async()=>{
  const f=fixture();expect((await f.POST(req({expectedSubject:"alice",expectedRevision:0,action:{type:"visitLesson",concept:"tcp"}}))).status).toBe(403);
  expect((await f.POST(req({expectedSubject:"alice",expectedRevision:0,action:pref}))).status).toBe(200);
  expect((await f.POST(req({expectedSubject:"alice",expectedRevision:0,action:{type:"clearMemory"}}))).status).toBe(409);
 });
});
