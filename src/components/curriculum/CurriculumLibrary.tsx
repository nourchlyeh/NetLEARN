"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStudentMemory } from "@/components/student/useStudentMemory";
import { concepts, modules, conceptById } from "@/lib/knowledge/curriculum";
import { browseConcepts, prerequisitePath } from "@/lib/knowledge/retrieval";
import { labForConcept } from "@/lib/labs/model";
import { sources } from "@/lib/knowledge/sources";
import type { TeachingLanguage } from "@/types/tutor";

export function CurriculumLibrary() {
  const memory=useStudentMemory();
  const preferred=useRef(false);
  const [saveNotice,setSaveNotice]=useState("");
  const [language, setLanguage] = useState<TeachingLanguage>("fr");
  const [query, setQuery] = useState("");
  const [moduleId, setModuleId] = useState("all");
  const [selectedId, setSelectedId] = useState<string>();
  const matched = query.trim() ? browseConcepts(query) : concepts;
  const filtered = matched.filter(concept => moduleId === "all" || concept.module === moduleId);
  const selected = selectedId ? conceptById.get(selectedId) : undefined;
  const openConcept = (id: string) => { setSelectedId(id); setSaveNotice(""); };
  useEffect(()=>{if(memory.snapshot&&!preferred.current){preferred.current=true;setLanguage(memory.snapshot.memory.preferences.language);}},[memory.snapshot]);
  return (
    <main className="library-page">
      <header className="library-top"><Link href="/" className="library-back">← Tuteur réseau</Link><Link href="/labs" className="library-back">Laboratoire</Link><Link href="/assessment" className="library-back">Entraînement</Link><Link href="/account" className="account-link">Mon espace</Link><div className="language" role="group" aria-label="Langue des cours"><button className={language === "fr" ? "selected" : ""} aria-pressed={language === "fr"} onClick={() => setLanguage("fr")}>Français</button><button className={language === "darija" ? "selected" : ""} aria-pressed={language === "darija"} onClick={() => setLanguage("darija")}>Darija</button></div></header>
      <div className="library-heading"><span className="eyebrow">BIBLIOTHÈQUE NETLEARN</span><h1>Les fondamentaux du réseau.</h1><p>{concepts.length} notions dans {modules.length} modules, avec définitions d’examen et références techniques. Accessible sans clé API.</p></div>
      <div className="library-controls"><label>Rechercher une notion<input type="search" value={query} onChange={event => {setQuery(event.target.value);setSelectedId(undefined);}} placeholder="Ex. table MAC, TCP, cut-through…"/></label><label>Module<select value={moduleId} onChange={event => {setModuleId(event.target.value);setSelectedId(undefined);}}><option value="all">Tous les modules</option>{modules.map(module => <option key={module.id} value={module.id}>{module.title}</option>)}</select></label></div>
      <div className="library-layout">
        <nav className="lesson-index" aria-label="Notions du programme"><p className="result-count">{filtered.length} notion{filtered.length !== 1 ? "s" : ""}</p>{filtered.length ? filtered.map(concept => <button key={concept.id} className={selectedId === concept.id ? "lesson-choice selected" : "lesson-choice"} aria-pressed={selectedId === concept.id} onClick={() => openConcept(concept.id)}><small>{modules.find(module => module.id === concept.module)?.title}</small><strong>{concept.title}</strong><span aria-hidden="true">›</span></button>) : <p>Aucune notion trouvée. Essaie un terme réseau différent.</p>}</nav>
        <section className="lesson-reader" aria-label="Leçon sélectionnée" aria-live="polite">
          {selected ? <><span className="eyebrow">{modules.find(module => module.id === selected.module)?.title}</span><h2>{selected.title}</h2>
            <div className="reader-block"><h3>Explication</h3><p>{selected.explanation[language]}</p></div>
            <div className="definition-card"><h3>Définition pour l’examen</h3><p>{selected.definition}</p></div>
            <div className="reader-block"><h3>Exemple concret</h3><p>{selected.example}</p></div>
            <div className="reader-block"><h3>À retenir</h3><ul>{selected.facts.map(fact => <li key={fact}>{fact}</li>)}</ul></div>
            <div className="misconception-card"><h3>Erreur fréquente</h3><p><strong>{selected.misconception.claim}</strong></p><p>{selected.misconception.correction}</p></div>
            {selected.prerequisites.length > 0 && <div className="reader-block"><h3>Notions à maîtriser avant</h3><div className="prereq-list">{selected.prerequisites.map(id => <button key={id} onClick={() => openConcept(id)}>{conceptById.get(id)?.title} ›</button>)}</div><details><summary>Parcours complet des prérequis ({prerequisitePath(selected.id).length})</summary><ol>{prerequisitePath(selected.id).map(concept => <li key={concept.id}><button className="text-button" onClick={() => openConcept(concept.id)}>{concept.title}</button></li>)}</ol></details></div>}
            {memory.snapshot?.memory.preferences.saveLearning&&<div className="memory-save"><button disabled={memory.busy} onClick={()=>void memory.mutate({type:"visitLesson",concept:selected.id}).then(ok=>{if(ok)setSaveNotice("Visite enregistrée.");})}>Enregistrer cette visite</button>{saveNotice&&<span role="status">{saveNotice}</span>}{memory.error&&<span role="alert">{memory.error}</span>}</div>}<div className="reader-actions"><Link className="ask-tutor" href={`/?concept=${selected.id}`}>Poser une question au tuteur IA</Link><Link className="lab-secondary-link" href={`/assessment?concept=${selected.id}`}>Tester cette notion ↗</Link>{labForConcept(selected.id)&&<Link className="lab-secondary-link" href={`/labs?lab=${labForConcept(selected.id)}`}>Voir la simulation ↗</Link>}</div><div className="reader-block"><h3>Références techniques</h3><ul className="source-links">{selected.sources.map(id => <li key={id}><a href={sources[id].url} target="_blank" rel="noreferrer">{sources[id].title} ↗</a></li>)}</ul></div>
          </> : <div className="reader-empty"><h2>Choisis une notion</h2><p>Commence par l’introduction, ou recherche directement ce que tu révises.</p><button onClick={() => {setQuery("");setModuleId("all");openConcept("network-basics");}}>Commencer par les bases</button></div>}
        </section>
      </div>
    </main>
  );
}
