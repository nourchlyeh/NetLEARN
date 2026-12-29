import { z } from "zod";
import { conceptById } from "../knowledge/curriculum";
import { MAX_HISTORY_CHARS, MAX_RESPONSE_CHARS, MAX_TURNS } from "../ai/contract";
import { isSourceId } from "../knowledge/sources";

// A subject comes from the server-side authentication adapter, never a request body.
export type StudentIdentity = Readonly<{ subject: string }>;
export const languageSchema = z.enum(["fr","darija"]);
export const preferenceSchema = z.object({language:languageSchema,saveConversations:z.boolean(),saveLearning:z.boolean()}).strict();
export type Preferences = z.infer<typeof preferenceSchema>;
export const defaultPreferences:Preferences = {language:"fr",saveConversations:false,saveLearning:false};
export const conceptIdSchema=z.string().refine(id=>conceptById.has(id),"Unknown curriculum concept");
const idSchema=z.string().uuid();
const sourceSchema=z.string().refine(isSourceId);
const storedTurn=z.discriminatedUnion("role",[
 z.object({role:z.literal("student"),text:z.string().trim().min(1).max(1000)}).strict(),
 z.object({role:z.literal("tutor"),text:z.string().trim().min(1).max(MAX_RESPONSE_CHARS),references:z.array(sourceSchema).max(16).optional()}).strict(),
]);
const conversationInput=z.object({
 id:idSchema,mode:z.enum(["preview","live"]),language:languageSchema,
 messages:z.array(storedTurn).min(2).max(MAX_TURNS*2)
}).strict().superRefine(({messages},ctx)=>{
 if(messages.length%2!==0||messages.some((m,i)=>m.role!==(i%2===0?"student":"tutor")))
  ctx.addIssue({code:"custom",message:"Only completed alternating turns may be saved."});
 if(messages.reduce((n,m)=>n+m.text.length,0)>MAX_HISTORY_CHARS)
  ctx.addIssue({code:"custom",message:"Conversation exceeds storage limit."});
});
export type ConversationInput=z.infer<typeof conversationInput>;
export type Conversation=ConversationInput&{updatedAt:string};
export type LessonVisit={concept:string;visitedAt:string};
export type PracticeRecord={
 id:string; assessmentId:string; mode:"quiz"|"case"|"exam"; createdAt:string;
 earned:number;possible:number;score:number;scale:10|20;
 concepts:{concept:string;earned:number;possible:number}[];
};
const answersSchema=z.record(z.string().max(120),z.string().max(120)).refine(o=>Object.keys(o).length<=100);
const assessmentInput=z.object({
 id:idSchema,mode:z.enum(["quiz","case","exam"]),seed:z.number().int().min(0).max(4294967295),
 scale:z.union([z.literal(10),z.literal(20)]),
 caseId:z.enum(["campus","addressing","switching"]).optional(),
 concepts:z.array(conceptIdSchema).min(1).max(25).optional(),
 previousIds:z.array(z.string().max(100)).max(25).optional(),
 answers:answersSchema
}).strict().superRefine((input,ctx)=>{
 if(input.mode==="case"&&!input.caseId)ctx.addIssue({code:"custom",message:"Case ID required."});
 if(input.mode!=="case"&&input.caseId)ctx.addIssue({code:"custom",message:"Case ID is only valid for case studies."});
});
export type AssessmentInput=z.infer<typeof assessmentInput>;
export const studentActionSchema=z.discriminatedUnion("type",[
 z.object({type:z.literal("preferences"),preferences:preferenceSchema}).strict(),
 z.object({type:z.literal("saveConversation"),conversation:conversationInput}).strict(),
 z.object({type:z.literal("deleteConversation"),id:idSchema}).strict(),
 z.object({type:z.literal("visitLesson"),concept:conceptIdSchema}).strict(),
 z.object({type:z.literal("savePractice"),attempt:assessmentInput}).strict(),
 z.object({type:z.literal("deletePractice"),id:idSchema}).strict(),
 z.object({type:z.literal("clearMemory")}).strict(),
]);
export type StudentAction=z.infer<typeof studentActionSchema>;
export type StudentMemory={
 preferences:Preferences;
 conversations:Conversation[];
 visits:LessonVisit[];
 practice:PracticeRecord[];
};
export type VersionedMemory={revision:number;memory:StudentMemory};
export const emptyMemory=():StudentMemory=>({preferences:{...defaultPreferences},conversations:[],visits:[],practice:[]});
export const LIMITS={conversations:20,practice:100,visits:25} as const;
