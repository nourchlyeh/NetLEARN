import {answerKey,type Answers,type Assessment,type Criterion,type CriterionResult,type Grade} from "./model";
// Conservative normalization for constrained answers, not semantic scoring of prose.
export function normalizeShort(value:string):string {
  return value.normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().trim().replace(/\s+/g," ").replace(/[.!?]+$/,"").trim();
}
export function gradeCriterion(criterion:Criterion,answer:string):CriterionResult {
  const spec=criterion.answer, blank=!answer.trim();
  let correct=false, expected:string;
  if(spec.kind==="choice"){expected=spec.correct;correct=answer===spec.correct;}
  else if(spec.kind==="integer"){expected=String(spec.correct);correct=/^\d+$/.test(answer.trim())&&Number(answer.trim())===spec.correct;}
  else {expected=spec.example;correct=spec.accepted.some(value=>normalizeShort(value)===normalizeShort(answer));}
  const status=blank?"blank":correct?"correct":"incorrect";
  return {id:criterion.id,earned:status==="correct"?criterion.points:0,possible:criterion.points,answer,expected,status,feedback:criterion.feedback};
}
export function gradeAssessment(assessment:Assessment,answers:Answers,scale:10|20):Grade {
  const questions=assessment.questions.map(q=>{
    const criteria=q.criteria.map(c=>gradeCriterion(c,answers[answerKey(q.id,c.id)]??""));
    return {id:q.id,concept:q.concept,criteria,earned:criteria.reduce((sum,c)=>sum+c.earned,0),possible:criteria.reduce((sum,c)=>sum+c.possible,0)};
  });
  const earned=questions.reduce((sum,q)=>sum+q.earned,0),possible=questions.reduce((sum,q)=>sum+q.possible,0);
  if(!possible)throw new Error("Assessment must have positive total points");
  return {earned,possible,score:Math.round(earned/possible*scale*100)/100,scale,questions,reviewConcepts:[...new Set(questions.filter(q=>q.earned<q.possible).map(q=>q.concept))]};
}
