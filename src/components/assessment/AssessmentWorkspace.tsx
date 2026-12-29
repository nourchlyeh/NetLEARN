"use client";
import Link from "next/link";
import { useEffect,useRef,useState } from "react";
import { useStudentMemory } from "@/components/student/useStudentMemory";
import { concepts, conceptById } from "@/lib/knowledge/curriculum";
import { labForConcept } from "@/lib/labs/model";
import { cases,createAssessment,type CaseId } from "@/lib/assessment/generate";
import { gradeAssessment } from "@/lib/assessment/grading";
import type { AssessmentInput } from "@/lib/student/model";
import {answerKey,type Answers,type AssessmentMode,type Grade} from "@/lib/assessment/model";
import type { TeachingLanguage } from "@/types/tutor";

const modes=[{id:"quiz",title:"Quiz",text:"Questions ciblées sur une notion ou le programme."},{id:"case",title:"Étude de cas",text:"Résous une situation réseau concrète."},{id:"exam",title:"Examen blanc",text:"Dix notions différentes, en conditions d’entraînement."}] as const;
export function AssessmentWorkspace({initialConcept}:{initialConcept:string}){
 const memory=useStudentMemory();
 const [saveNotice,setSaveNotice]=useState("");
 const preferred=useRef(false),owner=useRef<string|null>(null),attemptId=useRef<string|null>(null);
 const [language,setLanguage]=useState<TeachingLanguage>("fr");
 const [mode,setMode]=useState<AssessmentMode>("quiz");
 const [concept,setConcept]=useState(initialConcept);
 const [caseId,setCaseId]=useState<CaseId>("campus");
 const [scale,setScale]=useState<10|20>(10);
 const [seed,setSeed]=useState(1701);
 const [generation,setGeneration]=useState<Pick<AssessmentInput,"mode"|"seed"|"concepts"|"previousIds"|"caseId">>({mode:"quiz",seed:1701,concepts:initialConcept==="all"?undefined:[initialConcept]});
 const [assessment,setAssessment]=useState(()=>createAssessment(generation));
 const [answers,setAnswers]=useState<Answers>({});
 const [grade,setGrade]=useState<Grade>();
 const [revision,setRevision]=useState(false);
 const total=assessment.questions.reduce((n,q)=>n+q.criteria.length,0);
 const completed=assessment.questions.reduce((n,q)=>n+q.criteria.filter(c=>answers[answerKey(q.id,c.id)]?.trim()).length,0);
 const points=assessment.questions.reduce((n,q)=>n+q.criteria.reduce((s,c)=>s+c.points,0),0);
 function start(retry=false){
  const next=seed+1;
  const chosen=retry?grade?.reviewConcepts:mode==="quiz"&&concept!=="all"?[concept]:undefined;
  const params={mode:retry?"quiz" as const:mode,seed:next,concepts:chosen,caseId:!retry&&mode==="case"?caseId:undefined,previousIds:assessment.questions.map(q=>q.id)};
  setGeneration(params);setAssessment(createAssessment(params));attemptId.current=null;setSaveNotice("");
  setSeed(next);setAnswers({});setGrade(undefined);setRevision(retry);
 }
 function correct(){setGrade(gradeAssessment(assessment,answers,scale));}
 useEffect(()=>{
  const current=memory.snapshot?.account.id??null;
  if(owner.current&&owner.current!==current){setAnswers({});setGrade(undefined);attemptId.current=null;setSaveNotice("");setLanguage("fr");preferred.current=false;}
  owner.current=current;
  if(memory.snapshot&&!preferred.current){preferred.current=true;setLanguage(memory.snapshot.memory.preferences.language);}
 },[memory.snapshot]);
 async function savePractice(){
  if(!grade||!memory.snapshot?.memory.preferences.saveLearning)return;
  attemptId.current??=crypto.randomUUID();
  const ok=await memory.mutate({type:"savePractice",attempt:{...generation,id:attemptId.current,scale:grade.scale,answers}});
  if(ok)setSaveNotice("Résultat sauvegardé.");
 }
 const displayScore=(g:Grade)=>g.score.toLocaleString("fr-FR",{maximumFractionDigits:2})+" / "+g.scale;
 return <main className="assessment-page">
  <header className="library-top"><nav className="lab-nav" aria-label="Navigation"><Link className="library-back" href="/">← Tuteur</Link><Link className="library-back" href="/curriculum">Cours</Link><Link className="library-back" href="/labs">Laboratoire</Link><Link href="/account" className="account-link">Mon espace</Link></nav><div className="language" role="group" aria-label="Langue des corrections"><button aria-pressed={language==="fr"} className={language==="fr"?"selected":""} onClick={()=>setLanguage("fr")}>Français</button><button aria-pressed={language==="darija"} className={language==="darija"?"selected":""} onClick={()=>setLanguage("darija")}>Darija</button></div></header>
  <div className="library-heading"><h1>Entraîne-toi. Progresse.</h1><p>Teste tes connaissances, corrige tes erreurs et recommence. Exercices formatifs locaux, sans IA. Les résultats peuvent être sauvegardés sur demande ; les réponses brutes ne sont pas conservées.</p></div>
  <section className="assessment-settings" aria-label="Configurer un exercice">
   <div className="assessment-modes" role="group" aria-label="Type d’exercice">{modes.map(m=><button key={m.id} aria-pressed={mode===m.id} className={mode===m.id?"selected":""} onClick={()=>setMode(m.id)}><strong>{m.title}</strong><span>{m.text}</span></button>)}</div>
   <div className="assessment-config">
    {mode==="quiz"&&<label>Notion à réviser<select value={concept} onChange={e=>setConcept(e.target.value)}><option value="all">Toutes les notions</option>{concepts.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label>}
    {mode==="case"&&<label>Scénario<select value={caseId} onChange={e=>setCaseId(e.target.value as CaseId)}>{cases.map(c=><option key={c.id} value={c.id}>{c.title}</option>)}</select></label>}
    <label>Note sur<select value={scale} onChange={e=>setScale(Number(e.target.value) as 10|20)}><option value={10}>10</option><option value={20}>20</option></select></label>
    <button className="assessment-primary" onClick={()=>start()}>{completed>0&&!grade?"Remplacer l’exercice en cours":"Nouvel exercice"}</button>
   </div>
  </section>
  <section className="assessment-sheet" aria-label="Exercice en cours">
   <div className="assessment-summary"><div><h2>{revision?"Révision ciblée":assessment.title}</h2><p>{assessment.questions.length} questions · {points} points de barème {revision?"· Les questions peuvent se répéter si aucune variante n’est disponible.":""}</p></div><span>{completed} / {total} réponses</span></div>
   <progress aria-label="Réponses renseignées" max={total} value={completed}/>
   {assessment.context&&<div className="assessment-context"><h3>Situation</h3><p>{assessment.context}</p></div>}
   <p className="assessment-instructions">{language==="darija"?"Jawb b sigle, terme court ola nombre kifma matloub. Mlli tsali, chouf correction.":"Réponds par le terme court, le sigle ou le nombre demandé. Les réponses courtes sont comparées à une liste de variantes acceptées, pas évaluées comme du texte libre."}</p>
   {grade&&<section className="assessment-result" aria-label="Résultat de l’exercice" role="status"><div><span>NOTE D’ENTRAÎNEMENT</span><strong>{displayScore(grade)}</strong><p>{grade.earned} / {grade.possible} points du barème · {grade.reviewConcepts.length?grade.reviewConcepts.length+" notion(s) à revoir":"Toutes les réponses attendues sont correctes."}</p></div><div><p>{language==="darija"?"Had note ghir dyal entraînement, machi note officielle.":"Cette note est formative, non officielle et ne mesure pas encore ta maîtrise durable."}</p>{grade.reviewConcepts.length>0&&<button className="assessment-primary" onClick={()=>start(true)}>Refaire mes erreurs</button>}{memory.snapshot?.memory.preferences.saveLearning&&<div className="memory-save"><button disabled={memory.busy||saveNotice!==""} onClick={()=>void savePractice()}>Sauvegarder le résultat</button>{saveNotice&&<span role="status">{saveNotice}</span>}{memory.error&&<span role="alert">{memory.error}</span>}</div>}</div></section>}
   <form onSubmit={e=>{e.preventDefault();if(!grade)correct();}}>
    {assessment.questions.map((question,index)=>{
      const result=grade?.questions[index];
      return <article className="assessment-question" key={assessment.id+question.id}><div className="assessment-question-head"><h3>{index+1}. {question.prompt}</h3><span>{result?result.earned+" / ":""}{question.criteria.reduce((n,c)=>n+c.points,0)} pt</span></div>
       {question.criteria.map((c,i)=>{
        const key=answerKey(question.id,c.id),answer=answers[key]??"",correction=result?.criteria[i];
        return <fieldset key={key} className="assessment-criterion" disabled={!!grade}><legend>{c.prompt} <small>({c.points} pt)</small></legend>
          {c.answer.kind==="choice"?<div className="assessment-options">{c.answer.options.map(option=><label key={option} className={answer===option?"chosen":""}><input type="radio" name={key} value={option} checked={answer===option} onChange={()=>setAnswers(old=>({...old,[key]:option}))}/><span>{option}</span></label>)}</div>:<input className="assessment-input" aria-label={c.prompt} inputMode={c.answer.kind==="integer"?"numeric":"text"} type="text" maxLength={120} placeholder={c.answer.kind==="integer"?"Nombre entier":"Réponse courte"} value={answer} onChange={e=>setAnswers(old=>({...old,[key]:e.target.value}))}/>}
          {correction&&<div className={"criterion-feedback "+correction.status}><strong>{correction.status==="correct"?"Correct":correction.status==="blank"?"Non répondu":"À corriger"} · {correction.earned}/{correction.possible}</strong><p>Réponse attendue : {correction.expected}</p><p>{correction.feedback[language]}</p></div>}
        </fieldset>;
       })}
       {result&&result.earned<result.possible&&<div className="assessment-review"><Link href={`/?concept=${question.concept}`}>Revoir {conceptById.get(question.concept)?.title} avec le tuteur ↗</Link>{labForConcept(question.concept)&&<Link href={`/labs?lab=${labForConcept(question.concept)}`}>Voir la simulation ↗</Link>}</div>}
      </article>;
    })}
    {!grade?<div className="assessment-submit"><p>{total-completed>0?total-completed+" réponse(s) vide(s) seront notées 0.":"Toutes les réponses sont renseignées."}</p><button className="assessment-primary" type="submit">Corriger sur {scale}</button></div>:<div className="assessment-submit"><strong>Résultat : {displayScore(grade)}</strong><button className="assessment-primary" type="button" onClick={()=>grade.reviewConcepts.length?start(true):start()}>{grade.reviewConcepts.length?"Nouvelle révision ciblée":"Nouvel exercice"}</button></div>}
   </form>
  </section>
 </main>;
}
