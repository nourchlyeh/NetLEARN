import type { TeachingLanguage } from "../../types/tutor";
export type Bilingual = Record<TeachingLanguage,string>;
export type Criterion = {
  id:string; prompt:string; points:number; feedback:Bilingual;
  answer: { kind:"choice"; options:readonly string[]; correct:string } |
          { kind:"short"; accepted:readonly string[]; example:string } |
          { kind:"integer"; correct:number };
};
export type Question = { id:string; concept:string; prompt:string; criteria:readonly Criterion[] };
export type AssessmentMode = "quiz"|"case"|"exam";
export type Assessment = {id:string; mode:AssessmentMode; title:string; context?:string; questions:readonly Question[]};
export type Answers = Record<string,string>;
export type CriterionResult = {id:string; earned:number; possible:number; answer:string; expected:string; status:"correct"|"incorrect"|"blank"; feedback:Bilingual};
export type QuestionResult = {id:string; concept:string; earned:number; possible:number; criteria:CriterionResult[]};
export type Grade = { earned:number; possible:number; score:number; scale:10|20; questions:QuestionResult[]; reviewConcepts:string[] };
export const answerKey=(questionId:string,criterionId:string)=>questionId+":"+criterionId;
