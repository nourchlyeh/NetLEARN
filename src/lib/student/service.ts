import {createAssessment} from "../assessment/generate";
import {gradeAssessment} from "../assessment/grading";
import {
 emptyMemory,LIMITS,studentActionSchema,type StudentAction,type StudentIdentity,type StudentMemory,type VersionedMemory
} from "./model";

/** Provider must implement atomic comparison, scoped by identity. Missing row = revision 0.
 *  Do not permit direct browser writes to storage; CAS protects revocation against stale writers.
 *  Clearing memory retains an empty versioned tombstone so a stale write cannot resurrect it. */
export interface StudentMemoryStore {
 read(identity:StudentIdentity):Promise<VersionedMemory>;
 compareAndSet(identity:StudentIdentity,expectedRevision:number,memory:StudentMemory):Promise<boolean>;
}
export class MemoryError extends Error {
 constructor(readonly code:"unauthenticated"|"invalid"|"consent_required"|"conflict",message:string){super(message);}
}
function requireIdentity(identity:StudentIdentity|null|undefined):StudentIdentity {
 if(!identity||typeof identity.subject!=="string"||!identity.subject.trim()||identity.subject.length>200)
  throw new MemoryError("unauthenticated","Authentication is required.");
 return identity;
}
function apply(memory:StudentMemory,action:StudentAction,now:string):StudentMemory {
 switch(action.type){
  case "preferences":{
   const preferences=action.preferences;
   return {...memory,preferences,
    conversations:preferences.saveConversations?memory.conversations:[],
    visits:preferences.saveLearning?memory.visits:[],
    practice:preferences.saveLearning?memory.practice:[]};
  }
  case "clearMemory":return emptyMemory();
  case "deleteConversation":return {...memory,conversations:memory.conversations.filter(c=>c.id!==action.id)};
  case "deletePractice":return {...memory,practice:memory.practice.filter(c=>c.id!==action.id)};
  case "saveConversation":{
   if(!memory.preferences.saveConversations)throw new MemoryError("consent_required","Conversation storage is not enabled.");
   const item={...action.conversation,updatedAt:now};
   return {...memory,conversations:[item,...memory.conversations.filter(c=>c.id!==item.id)].slice(0,LIMITS.conversations)};
  }
  case "visitLesson":{
   if(!memory.preferences.saveLearning)throw new MemoryError("consent_required","Learning history is not enabled.");
   return {...memory,visits:[{concept:action.concept,visitedAt:now},...memory.visits.filter(v=>v.concept!==action.concept)].slice(0,LIMITS.visits)};
  }
  case "savePractice":{
   if(!memory.preferences.saveLearning)throw new MemoryError("consent_required","Learning history is not enabled.");
   if(memory.practice.some(p=>p.id===action.attempt.id))return memory;
   const a=action.attempt,assessment=createAssessment(a);
   const grade=gradeAssessment(assessment,a.answers,a.scale);
   const perConcept=new Map<string,{concept:string;earned:number;possible:number}>();
   for(const q of grade.questions){const c=perConcept.get(q.concept)??{concept:q.concept,earned:0,possible:0};c.earned+=q.earned;c.possible+=q.possible;perConcept.set(q.concept,c);}
   const item={id:a.id,assessmentId:assessment.id,mode:assessment.mode,createdAt:now,
    earned:grade.earned,possible:grade.possible,score:grade.score,scale:grade.scale,concepts:[...perConcept.values()]};
   return {...memory,practice:[item,...memory.practice].slice(0,LIMITS.practice)};
  }
 }
}
export function createStudentMemoryService(store:StudentMemoryStore,clock=()=>new Date()){
 return {
  async read(identity:StudentIdentity|null|undefined){return store.read(requireIdentity(identity));},
  async mutate(identity:StudentIdentity|null|undefined,expectedRevision:number,input:unknown):Promise<VersionedMemory>{
   const who=requireIdentity(identity);
   const parsed=studentActionSchema.safeParse(input);
   if(!parsed.success||!Number.isSafeInteger(expectedRevision)||expectedRevision<0)
    throw new MemoryError("invalid","Invalid memory request.");
   const current=await store.read(who);
   if(current.revision!==expectedRevision)throw new MemoryError("conflict","Learning history changed; reload before trying again.");
   const next=apply(current.memory,parsed.data,clock().toISOString());
   if(!await store.compareAndSet(who,current.revision,next))throw new MemoryError("conflict","Learning history changed; reload before trying again.");
   return {revision:current.revision+1,memory:next};
  }
 };
}
