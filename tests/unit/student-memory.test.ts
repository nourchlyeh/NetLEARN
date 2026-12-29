import {describe,it,expect} from "vitest";
import {createStudentMemoryService,type StudentMemoryStore} from "../../src/lib/student/service";
import {emptyMemory,LIMITS,type StudentIdentity,type StudentMemory,type VersionedMemory} from "../../src/lib/student/model";
import {createAssessment} from "../../src/lib/assessment/generate";
import {answerKey} from "../../src/lib/assessment/model";

// Test-only adapter. No production authentication or persistence is simulated.
function fixture(){
 const rows=new Map<string,VersionedMemory>();
 const store:StudentMemoryStore={
  async read({subject}){return structuredClone(rows.get(subject)??{revision:0,memory:emptyMemory()});},
  async compareAndSet({subject},expectedRevision,memory){
   if((rows.get(subject)?.revision??0)!==expectedRevision)return false;
   rows.set(subject,structuredClone({revision:expectedRevision+1,memory}));return true;
  }
 };
 const service=createStudentMemoryService(store,()=>new Date("2026-01-01T12:00:00.000Z"));
 return {store,service};
}
const alice:StudentIdentity={subject:"provider:alice"},bob:StudentIdentity={subject:"provider:bob"};
const consent={type:"preferences",preferences:{language:"darija",saveConversations:true,saveLearning:true}};
const chatId="123e4567-e89b-42d3-a456-426614174000",practiceId="123e4567-e89b-42d3-a456-426614174001";
const chat={type:"saveConversation",conversation:{id:chatId,mode:"preview",language:"darija",messages:[{role:"student",text:"Mfhmtch TCP"},{role:"tutor",text:"TCP kayrteb octets."}]}};
function attempt(){
 const a=createAssessment({mode:"quiz",concepts:["ethernet-mac"],seed:2});
 const answers=Object.fromEntries(a.questions.flatMap(q=>q.criteria.map(c=>[answerKey(q.id,c.id),c.answer.kind==="short"?c.answer.example:String(c.answer.correct)])));
 return {type:"savePractice",attempt:{id:practiceId,mode:"quiz",seed:2,concepts:["ethernet-mac"],scale:10,answers}};
}
describe("student memory domain",()=>{
 it("requires trusted authenticated identity, rejects empty or missing subjects",async()=>{
  const {service}=fixture();
  for(const identity of [null,undefined,{subject:""}]){
   await expect(service.read(identity)).rejects.toMatchObject({code:"unauthenticated"});
   await expect(service.mutate(identity,0,consent)).rejects.toMatchObject({code:"unauthenticated"});
  }
 });
 it("defaults to memory disabled; requires separate explicit opt-in",async()=>{
  const {service}=fixture();
  expect((await service.read(alice)).memory).toEqual(emptyMemory());
  for(const action of [chat,{type:"visitLesson",concept:"tcp"},attempt()])await expect(service.mutate(alice,0,action)).rejects.toMatchObject({code:"consent_required"});
  await service.mutate(alice,0,{type:"preferences",preferences:{language:"darija",saveConversations:true,saveLearning:false}});
  await service.mutate(alice,1,chat);
  await expect(service.mutate(alice,2,attempt())).rejects.toMatchObject({code:"consent_required"});
 });
 it("confines reads, updates and deletion to the authenticated identity",async()=>{
  const {service}=fixture();
  await service.mutate(alice,0,consent);await service.mutate(alice,1,chat);await service.mutate(alice,2,attempt());
  expect((await service.read(bob)).memory).toEqual(emptyMemory());
  await service.mutate(bob,0,{type:"deleteConversation",id:chatId});
  expect((await service.read(alice)).memory.conversations).toHaveLength(1);
  await service.mutate(bob,1,{type:"clearMemory"});
  expect((await service.read(alice)).memory.practice).toHaveLength(1);
  await expect(service.mutate(bob,2,{...chat,studentId:alice.subject})).rejects.toMatchObject({code:"invalid"});
 });
 it("validates complete alternating conversation pairs, source IDs, limits and foreign fields",async()=>{
  const {service}=fixture();await service.mutate(alice,0,consent);
  for(const conversation of [
   {...chat.conversation,messages:[{role:"tutor",text:"x"},{role:"student",text:"y"}]},
   {...chat.conversation,messages:[{role:"student",text:"x"}]},
   {...chat.conversation,messages:[{role:"student",text:"x"},{role:"tutor",text:""}]},
   {...chat.conversation,messages:[{role:"student",text:"x"},{role:"tutor",text:"y",references:["fake"]}]},
   {...chat.conversation,messages:[{role:"student",text:"x".repeat(1001)},{role:"tutor",text:"y"}]},
   {...chat.conversation,studentId:"bob"},
  ])await expect(service.mutate(alice,1,{type:"saveConversation",conversation})).rejects.toMatchObject({code:"invalid"});
  expect((await service.read(alice)).revision).toBe(1);
 });
 it("recomputes formative scores from answers, not a claimed client grade",async()=>{
  const {service}=fixture();await service.mutate(alice,0,consent);
  await expect(service.mutate(alice,1,{...attempt(),attempt:{...attempt().attempt,score:20}})).rejects.toMatchObject({code:"invalid"});
  const a=attempt();const key=Object.keys(a.attempt.answers)[0];a.attempt.answers[key]="wrong";
  const result=await service.mutate(alice,1,a),record=result.memory.practice[0];
  expect(record).toMatchObject({earned:1,possible:2,score:5,scale:10,concepts:[{concept:"ethernet-mac",earned:1,possible:2}]});
  expect(record).not.toHaveProperty("answers");
  expect((await service.mutate(alice,2,attempt())).memory.practice).toEqual([record]);
 });
 it("records lesson visits without claiming completion or mastery",async()=>{
  const {service}=fixture();await service.mutate(alice,0,consent);
  await service.mutate(alice,1,{type:"visitLesson",concept:"tcp"});
  const result=await service.mutate(alice,2,{type:"visitLesson",concept:"tcp"});
  expect(result.memory.visits).toEqual([{concept:"tcp",visitedAt:"2026-01-01T12:00:00.000Z"}]);
  await expect(service.mutate(alice,3,{type:"visitLesson",concept:"unknown"})).rejects.toMatchObject({code:"invalid"});
 });
 it("revokes conversation consent and deletes only that category atomically",async()=>{
  const {service}=fixture();await service.mutate(alice,0,consent);await service.mutate(alice,1,chat);await service.mutate(alice,2,attempt());
  const result=await service.mutate(alice,3,{type:"preferences",preferences:{language:"fr",saveConversations:false,saveLearning:true}});
  expect(result.memory.conversations).toEqual([]);expect(result.memory.practice).toHaveLength(1);
  await expect(service.mutate(alice,3,chat)).rejects.toMatchObject({code:"conflict"});
  await expect(service.mutate(alice,4,chat)).rejects.toMatchObject({code:"consent_required"});
 });
 it("revoking learning consent removes practice and visits while retaining conversation history",async()=>{
  const {service}=fixture();await service.mutate(alice,0,consent);await service.mutate(alice,1,chat);await service.mutate(alice,2,attempt());await service.mutate(alice,3,{type:"visitLesson",concept:"vlan"});
  const result=await service.mutate(alice,4,{type:"preferences",preferences:{language:"fr",saveConversations:true,saveLearning:false}});
  expect(result.memory.practice).toEqual([]);expect(result.memory.visits).toEqual([]);expect(result.memory.conversations).toHaveLength(1);
 });
 it("clears memory and retains a tombstone against stale writes",async()=>{
  const {service}=fixture();await service.mutate(alice,0,consent);await service.mutate(alice,1,chat);
  const cleared=await service.mutate(alice,2,{type:"clearMemory"});
  expect(cleared).toEqual({revision:3,memory:emptyMemory()});
  await expect(service.mutate(alice,2,chat)).rejects.toMatchObject({code:"conflict"});
  await expect(service.mutate(alice,3,chat)).rejects.toMatchObject({code:"consent_required"});
 });
 it("rejects concurrent writes to the same revision; reload is required",async()=>{
  const {service}=fixture();await service.mutate(alice,0,consent);
  const results=await Promise.allSettled([service.mutate(alice,1,chat),service.mutate(alice,1,attempt())]);
  expect(results.filter(r=>r.status==="fulfilled")).toHaveLength(1);
  expect(results.filter(r=>r.status==="rejected")).toHaveLength(1);
  expect((await service.read(alice)).revision).toBe(2);
 });
 it("supports deletion by record ID and enforces bounded retention",async()=>{
  const {service}=fixture();await service.mutate(alice,0,consent);
  for(let i=0;i<LIMITS.conversations+2;i++)await service.mutate(alice,i+1,{...chat,conversation:{...chat.conversation,id:`123e4567-e89b-42d3-a456-${String(i).padStart(12,"0")}`}});
  let result=await service.read(alice);expect(result.memory.conversations).toHaveLength(LIMITS.conversations);
  result=await service.mutate(alice,result.revision,{type:"deleteConversation",id:result.memory.conversations[0].id});
  expect(result.memory.conversations).toHaveLength(LIMITS.conversations-1);
  result=await service.mutate(alice,result.revision,attempt());
  result=await service.mutate(alice,result.revision,{type:"deletePractice",id:practiceId});expect(result.memory.practice).toEqual([]);
 });
});
