import {describe,expect,it} from "vitest";
import {concepts} from "../../src/lib/knowledge/curriculum";
import {calculateIPv4Subnet} from "../../src/lib/knowledge/subnet";
import {questionBank} from "../../src/lib/assessment/bank";
import {cases,createAssessment} from "../../src/lib/assessment/generate";
import {gradeAssessment,gradeCriterion,normalizeShort} from "../../src/lib/assessment/grading";
import {answerKey,type Answers,type Assessment} from "../../src/lib/assessment/model";
function correctAnswers(a:Assessment):Answers{
 return Object.fromEntries(a.questions.flatMap(q=>q.criteria.map(c=>[answerKey(q.id,c.id),c.answer.kind==="short"?c.answer.example:String(c.answer.correct)])));
}
describe("authored assessment bank",()=>{
 it("covers all 25 concepts with globally unique question IDs, positive rubrics and valid unique options",()=>{
  expect(new Set(questionBank.map(q=>q.concept))).toEqual(new Set(concepts.map(c=>c.id)));
  expect(new Set(questionBank.map(q=>q.id)).size).toBe(questionBank.length);
  for(const q of questionBank){
   expect(new Set(q.criteria.map(c=>c.id)).size).toBe(q.criteria.length);
   for(const c of q.criteria){
    expect(c.points).toBeGreaterThan(0);expect(Number.isInteger(c.points)).toBe(true);
    expect(c.feedback.fr).toBeTruthy();expect(c.feedback.darija).toBeTruthy();
    if(c.answer.kind==="choice"){expect(new Set(c.answer.options).size).toBe(c.answer.options.length);expect(c.answer.options).toContain(c.answer.correct);}
   }
  }
 });
 it("accepts French accents, mixed-language aliases, casing, and restrained punctuation only",()=>{
  const c=questionBank.find(q=>q.id==="star-center")!.criteria[0];
  for(const value of [" ÉTOILE ","en etoile","Star","Topologie en étoile."])expect(gradeCriterion(c,value).status).toBe("correct");
  for(const value of ["pas étoile","étoile ou bus","une étoile sans centre","", "étoiles"])expect(gradeCriterion(c,value).earned).toBe(0);
  expect(normalizeShort("  ÉTOILE   Hiérarchique ")).toBe("etoile hierarchique");
 });
 it("gives partial credit for identifying router but confusing its OSI layer",()=>{
  const q=questionBank.find(q=>q.id==="router-layer")!;
  const a:Assessment={id:"test",mode:"quiz",title:"test",questions:[q]};
  const g=gradeAssessment(a,{"router-layer:a":"switch couche 3","router-layer:b":"2"},20);
  expect(g.score).toBe(10);expect(g.earned).toBe(1);expect(g.possible).toBe(2);
  expect(g.reviewConcepts).toEqual(["router-ap"]);
 });
 it("does not accept numeric expressions, decimals, or units when a plain integer is requested",()=>{
  const c=questionBank.find(q=>q.id==="mac-size")!.criteria[0];
  expect(gradeCriterion(c," 6 ").earned).toBe(1);
  for(const value of ["6.0","6 octets","6e0","6+0","-6","  "])expect(gradeCriterion(c,value).earned).toBe(0);
  expect(gradeCriterion(c," ").status).toBe("blank");
 });
 it("rejects a direct contradiction and wrong VLAN/learning choices",()=>{
  const q=questionBank.find(q=>q.id==="mac-source")!;
  expect(gradeCriterion(q.criteria[0],"MAC destination de B").status).toBe("incorrect");
  expect(gradeCriterion(q.criteria[1],"Envoi vers tous les VLAN").status).toBe("incorrect");
  expect(gradeCriterion(q.criteria[0],"MAC source de A et MAC destination de B").status).toBe("incorrect");
 });
});
describe("deterministic generation and grading",()=>{
 it("generates reproducible quizzes and exams without duplicate concepts or changing authored bank",()=>{
  for(const mode of ["quiz","exam"] as const){
   const a=createAssessment({mode,seed:42});expect(a).toEqual(createAssessment({mode,seed:42}));
   expect(a.questions.length).toBe(mode==="quiz"?5:10);expect(new Set(a.questions.map(q=>q.concept)).size).toBe(a.questions.length);
   expect(a).not.toEqual(createAssessment({mode,seed:43}));
   expect(gradeAssessment(a,correctAnswers(a),20).score).toBe(20);
   expect(gradeAssessment(a,{},10).score).toBe(0);
  }
 });
 it("targets only requested concepts and prefers a new question when available",()=>{
  const a=createAssessment({mode:"quiz",seed:1,concepts:["topologies","tcp"]});
  const b=createAssessment({mode:"quiz",seed:2,concepts:["topologies","tcp"],previousIds:a.questions.map(q=>q.id)});
  expect(b.questions.map(q=>q.concept).sort()).toEqual(["tcp","topologies"]);
  expect(b.questions.every(q=>!a.questions.some(prev=>prev.id===q.id))).toBe(true);
 });
 it("ignores extra keys and computes review concepts from incomplete rubric results",()=>{
  const a=createAssessment({mode:"quiz",seed:1,concepts:["osi"]});
  const answers=correctAnswers(a);delete answers[Object.keys(answers)[0]];
  const g=gradeAssessment(a,{...answers,unrelated:"100"},10);
  expect(g.score).toBeLessThan(10);expect(g.reviewConcepts).toEqual(["osi"]);expect(g.questions[0].criteria[0].status).toBe("blank");
 });
 for(const c of cases)it("grades case "+c.id+" with exactly ten rubric points",()=>{
  for(const seed of [1,2,3,1701,1702,0xffffffff]){
   const a=createAssessment({mode:"case",caseId:c.id,seed});
   const full=gradeAssessment(a,correctAnswers(a),10);
   expect(full.possible).toBe(10);expect(full.score).toBe(10);expect(full.reviewConcepts).toEqual([]);
   const answers=correctAnswers(a);delete answers[Object.keys(answers)[0]];
   const partial=gradeAssessment(a,answers,20);
   expect(partial.score).toBe(18);expect(partial.reviewConcepts.length).toBe(1);
  }
 });
 it("derives all subnet fields from the supplied CIDR across generated scenarios",()=>{
  for(let seed=1;seed<=100;seed++){
   const a=createAssessment({mode:"case",caseId:"addressing",seed});
   const cidr=a.context!.match(/192\.168\.\d+\.\d+\/\d+/)![0],s=calculateIPv4Subnet(cidr)!;
   const answers=correctAnswers(a);
   expect(answers).toMatchObject({"address-calc:mask":s.mask,"address-calc:network":s.first,"address-calc:broadcast":s.broadcast,"address-calc:total":String(s.size),"address-calc:hosts":String(s.usableCount),"address-calc:first":s.firstHost,"address-calc:last":s.lastHost});
  }
 });
 it("derives campus total from generated room counts",()=>{
  for(let seed=1;seed<=50;seed++){
   const a=createAssessment({mode:"case",caseId:"campus",seed});
   const counts=[...a.context!.matchAll(/\((\d+) PC\)/g)].map(m=>Number(m[1]));
   expect(counts.length).toBe(3);expect(correctAnswers(a)["campus-count:a"]).toBe(String(counts.reduce((x,y)=>x+y,0)));
  }
 });
 it("rounds normalized grades predictably",()=>{
  const a=createAssessment({mode:"case",caseId:"campus",seed:1});
  const answers=correctAnswers(a);
  const selected={...a,questions:a.questions.slice(0,3)};
  delete answers[Object.keys(answers)[0]];
  expect(gradeAssessment(selected,answers,10).score).toBe(7.5);
 });
});
