"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { labCatalog, type LabId } from "@/lib/labs/model";
import { defaultOptions, labSteps, type Options } from "@/lib/labs/scenarios";
import { sources } from "@/lib/knowledge/sources";
import type { TeachingLanguage } from "@/types/tutor";
import { NetworkDiagram } from "./NetworkDiagram";

function SelectOption<T extends string>({label,value,options,onChange}:{label:string;value:T;options:readonly {value:T;label:string}[];onChange:(value:T)=>void}) {
  return <label className="lab-select">{label}<select aria-label={label} value={value} onChange={e=>onChange(e.target.value as T)}>{options.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select></label>;
}
function Check({label,checked,onChange}:{label:string;checked:boolean;onChange:(value:boolean)=>void}) {
  return <label className="lab-check"><input type="checkbox" checked={checked} onChange={e=>onChange(e.target.checked)}/>{label}</label>;
}
export function LabWorkspace({initialLab}:{initialLab:LabId}) {
  const [lab,setLab]=useState(initialLab);
  const [language,setLanguage]=useState<TeachingLanguage>("fr");
  const [options,setOptions]=useState<Options>(defaultOptions);
  const [index,setIndex]=useState(0);
  const [playing,setPlaying]=useState(false);
  const selected=labCatalog.find(item=>item.id===lab)!;
  const steps=labSteps(lab,options);
  const step=steps[index] ?? steps[0];
  useEffect(()=>{
    if(!playing)return;
    if(index>=steps.length-1){setPlaying(false);return;}
    const timer=window.setTimeout(()=>setIndex(i=>Math.min(steps.length-1,i+1)),1800);
    return ()=>window.clearTimeout(timer);
  },[playing,index,steps.length]);
  function change<K extends keyof Options>(key:K,value:Options[K]) {
    setPlaying(false);setIndex(0);setOptions(old=>({...old,[key]:value}));
  }
  function choose(id:LabId) {setPlaying(false);setIndex(0);setOptions(defaultOptions);setLab(id);}
  function go(index:number) {setPlaying(false);setIndex(Math.max(0,Math.min(steps.length-1,index)));}
  return <main className="labs-page">
    <header className="library-top"><div className="lab-nav"><Link href="/" className="library-back">← Tuteur réseau</Link><Link href="/curriculum" className="library-back">Cours</Link><Link href="/assessment" className="library-back">Entraînement</Link><Link href="/account" className="account-link">Mon espace</Link></div><div className="language" role="group" aria-label="Langue des simulations"><button className={language==="fr"?"selected":""} aria-pressed={language==="fr"} onClick={()=>setLanguage("fr")}>Français</button><button className={language==="darija"?"selected":""} aria-pressed={language==="darija"} onClick={()=>setLanguage("darija")}>Darija</button></div></header>
    <div className="library-heading"><span className="eyebrow">LABORATOIRE NETLEARN</span><h1>Observe le réseau en action.</h1><p>Change les paramètres, avance étape par étape et observe le trajet des données. Aucune connexion à une IA nécessaire.</p></div>
    <div className="lab-layout">
      <nav className="lab-index" aria-label="Simulations disponibles">{labCatalog.map(item=><button key={item.id} className={"lab-choice"+(lab===item.id?" selected":"")} aria-pressed={lab===item.id} onClick={()=>choose(item.id)}><strong>{item.title}</strong><span>{item.description}</span></button>)}</nav>
      <section className="lab-panel" aria-label="Simulation active">
        <div className="lab-head"><div><h2>{selected.title}</h2><p>{selected.description}</p></div><span className="lab-offline">Simulation locale</span></div>
        <div className="lab-config">
          {lab==="hub-switch"&&<><SelectOption label="Équipement" value={options.device} options={[{value:"hub",label:"Hub"},{value:"switch",label:"Switch"}]} onChange={v=>change("device",v)}/><SelectOption label="Destinataire" value={options.target} options={[{value:"B",label:"PC B"},{value:"C",label:"PC C"},{value:"D",label:"PC D"}]} onChange={v=>change("target",v)}/>{options.device==="switch"&&<Check label="MAC du destinataire déjà connue" checked={options.warm} onChange={v=>change("warm",v)}/>}</>}
          {lab==="topologies"&&<><SelectOption label="Topologie" value={options.topology} options={[{value:"star",label:"Étoile"},{value:"hierarchical",label:"Étoile hiérarchique"},{value:"mesh",label:"Maillage complet"},{value:"ring",label:"Anneau"},{value:"bus",label:"Bus partagé"}]} onChange={v=>change("topology",v)}/><Check label="Simuler une panne" checked={options.failure} onChange={v=>change("failure",v)}/></>}
          {lab==="osi"&&<SelectOption label="Sens" value={options.direction} options={[{value:"send",label:"Encapsulation (émission)"},{value:"receive",label:"Décapsulation (réception)"}]} onChange={v=>change("direction",v)}/>}
          {lab==="mac-learning"&&<p className="lab-config-note">Table vide au départ · PC A communique avec PC C · VLAN 10</p>}
          {lab==="tcp-handshake"&&<SelectOption label="Séquence initiale du client" value={String(options.clientISN)} options={[{value:"100",label:"100"},{value:"4200",label:"4200"},{value:"4294967295",label:"4 294 967 295 (bouclage 32 bits)"}]} onChange={v=>change("clientISN",Number(v))}/>}
          {lab==="vlan"&&<SelectOption label="VLAN du PC B" value={options.sameVlan?"10":"20"} options={[{value:"10",label:"VLAN 10 (même VLAN que A)"},{value:"20",label:"VLAN 20 (différent de A)"}]} onChange={v=>change("sameVlan",v==="10")}/>}
          {lab==="forwarding"&&<><SelectOption label="Mode de commutation" value={options.mode} options={[{value:"cut",label:"Cut-through"},{value:"store",label:"Store-and-forward"}]} onChange={v=>change("mode",v)}/><Check label="FCS valide" checked={options.valid} onChange={v=>change("valid",v)}/></>}
        </div>
        <div className="lab-step-view" aria-live="polite">
          <div className="step-heading"><span>Étape {index+1} / {steps.length}</span><h3>{step.title}</h3></div>
          {step.diagramLabel&&<p className="diagram-label">{step.diagramLabel}</p>}
          {step.nodes&&step.edges&&<><div className="diagram-scroll"><NetworkDiagram nodes={step.nodes} edges={step.edges}/></div><div className="diagram-legend"><span><i className="legend-flow"/>Trajet actif</span><span><i className="legend-idle"/>Inactif</span>{step.edges.some(e=>e.state==="blocked")&&<span><i className="legend-blocked"/>Non transmis</span>}{step.edges.some(e=>e.state==="failed")&&<span><i className="legend-failed"/>En panne</span>}</div></>}
          {step.stack&&<div className="osi-stack">{step.stack.map(row=><div key={row.number} className={"osi-row"+(row.active?" active":"")}><b>{row.number}</b><strong>{row.title}</strong><small>{row.role}</small>{row.active&&<span>← Active</span>}</div>)}</div>}
          {step.packet&&<div className="packet-strip" aria-label="Structure des données">{step.packet.map((part,i)=><div key={i} className={"packet-part "+part.kind+(part.active===false?" pending":"")}>{part.label}{part.active===false&&<small>Pas encore reçu</small>}</div>)}</div>}
          {step.outcome&&<div className="lab-outcome">{step.outcome}</div>}
          <p className="lab-explanation">{step.explanation[language]}</p>
          {step.table&&<div className="mac-panel"><h4>Table MAC · {step.table.length} entrée{step.table.length!==1?"s":""}</h4>{step.table.length?<div className="mac-table-scroll"><table><thead><tr><th>Adresse MAC</th><th>Port</th><th>VLAN</th></tr></thead><tbody>{step.table.map(entry=><tr key={entry.vlan+entry.mac}><td>{entry.mac}</td><td>{entry.port}</td><td>{entry.vlan}</td></tr>)}</tbody></table></div>:<p>Aucune adresse apprise.</p>}</div>}
        </div>
        <div className="lab-progress" aria-label="Étapes de la simulation">{steps.map((s,i)=><button key={s.title} title={s.title} aria-label={"Aller à l’étape "+(i+1)+": "+s.title} aria-current={i===index?"step":undefined} className={i<=index?"reached":""} onClick={()=>go(i)}/>)}</div>
        <div className="lab-actions"><button onClick={()=>go(0)}>Recommencer</button><div><button disabled={index===0} onClick={()=>go(index-1)}>← Précédent</button><button onClick={()=>{if(playing){setPlaying(false);}else{if(index===steps.length-1)setIndex(0);setPlaying(true);}}}>{playing?"Pause":"Lecture auto"}</button><button className="lab-primary" disabled={index===steps.length-1} onClick={()=>go(index+1)}>Suivant →</button></div></div>
        <details className="lab-references"><summary>Références et limites de la simulation</summary><p>Modèle pédagogique déterministe, pas un émulateur ou un réseau réel. Les événements, adresses et états illustrent uniquement les scénarios indiqués.</p><ul>{selected.sourceIds.map(id=><li key={id}><a href={sources[id].url} target="_blank" rel="noreferrer">{sources[id].title}</a></li>)}</ul></details>
        <Link className="ask-tutor" href={`/?concept=${selected.concept}`}>Approfondir avec le tuteur IA</Link><Link className="lab-secondary-link assessment-lab-link" href={`/assessment?concept=${selected.concept}`}>Tester cette notion ↗</Link>
      </section>
    </div>
  </main>;
}
