"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useStudentMemory } from "@/components/student/useStudentMemory";
import { sources, isSourceId } from "@/lib/knowledge/sources";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { selectHistory, MAX_HISTORY_CHARS } from "@/lib/ai/contract";
import { readTutorStream } from "@/lib/ai/stream-client";
import { lessons } from "@/lib/pedagogy/lessons";
import { previewReply } from "@/lib/pedagogy/preview";
import type { Message, TeachingLanguage, TopicId } from "@/types/tutor";

export function TutorWorkspace({ initialPrompt,resumeId }: { initialPrompt?: string;resumeId?:string }) {
  const memory=useStudentMemory();
  const [saveNotice,setSaveNotice]=useState("");
  const conversationId=useRef<string|null>(null),owner=useRef<string|null>(null),loadedResume=useRef(false),preferred=useRef(false);
  const [language, setLanguage] = useState<TeachingLanguage>("fr");
  const [messages, setMessages] = useState<Message[]>([]);
  const [topic, setTopic] = useState<TopicId>();
  const [draft, setDraft] = useState(initialPrompt ?? "");
  const [mode, setMode] = useState<"preview" | "live">(initialPrompt ? "live" : "preview");
  const [accessCode, setAccessCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const id = useRef(0);
  useEffect(() => { if (messages.length) end.current?.scrollIntoView({ behavior: "instant", block: "nearest" }); }, [messages]);
  useEffect(() => () => request.current?.abort(), []);
  useEffect(()=>{
    const current=memory.snapshot?.account.id??null;
    if(owner.current&&owner.current!==current){reset();setLanguage("fr");preferred.current=false;loadedResume.current=true;}
    owner.current=current;
    if(memory.snapshot&&!preferred.current){preferred.current=true;setLanguage(memory.snapshot.memory.preferences.language);}
    if(resumeId&&memory.ready&&!loadedResume.current){
      loadedResume.current=true;
      const saved=memory.snapshot?.memory.conversations.find(c=>c.id===resumeId);
      if(!saved){setError("Conversation introuvable ou accès non autorisé.");return;}
      conversationId.current=saved.id;setMode(saved.mode);setLanguage(saved.language);setDraft("");setTopic(undefined);
      setMessages(saved.messages.map(m=>({id:String(++id.current),role:m.role,text:m.text,references:m.role==="tutor"?m.references?.filter(isSourceId):undefined})));
      setSaveNotice("Conversation reprise. En mode IA, poursuivre envoie les derniers échanges au fournisseur.");
    }
  },[memory.snapshot,memory.ready,resumeId]);
  async function saveConversation(){
    if(!memory.snapshot?.memory.preferences.saveConversations||busy||!messages.length)return;
    const pairs=messages.slice(-20);
    while(pairs.reduce((n,m)=>n+m.text.length,0)>MAX_HISTORY_CHARS&&pairs.length>2)pairs.splice(0,2);
    const turns=pairs.map(m=>m.role==="student"?{role:"student" as const,text:m.text}:{role:"tutor" as const,text:m.text,references:m.references});
    conversationId.current??=crypto.randomUUID();
    const ok=await memory.mutate({type:"saveConversation",conversation:{id:conversationId.current,mode,language,messages:turns}});
    if(ok)setSaveNotice("Conversation sauvegardée.");
  }

  async function send(value: string) {
    const text = value.trim();
    if (!text || text.length > 1000 || request.current) return;
    setError("");setSaveNotice("");
    const studentMessage: Message = { id: String(++id.current), role: "student", text };
    if (mode === "preview") {
      const answer = previewReply(text, language, topic);
      const tutorMessage: Message = { id: String(++id.current), role: "tutor", text: answer.text };
      setMessages(old => [...old, studentMessage, tutorMessage]);
      setTopic(answer.topic); setDraft(""); return;
    }
    if (!accessCode.trim()) { setError("Entre le code d’accès privé pour utiliser le mode IA."); setDraft(text); return; }
    const controller = new AbortController();
    request.current = controller;
    setBusy(true); setDraft("");
    const tutorMessage: Message = { id: String(++id.current), role: "tutor", text: "" };
    setMessages([...messages, studentMessage, tutorMessage]);
    try {
      const response = await fetch("/api/tutor", {
        method: "POST", headers: { "Content-Type": "application/json", "X-NetLEARN-Access": accessCode.trim() },
        body: JSON.stringify({ language, messages: selectHistory(messages, text) }), signal: controller.signal
      });
      await readTutorStream(response, answer => {
        if (request.current === controller && !controller.signal.aborted)
          setMessages(old => old.map(message => message.id === tutorMessage.id ? { ...message, text: answer } : message));
      }, references => {
        if (request.current === controller && !controller.signal.aborted)
          setMessages(old => old.map(message => message.id === tutorMessage.id ? { ...message, references } : message));
      });
    } catch (cause) {
      if (request.current === controller) {
        setMessages(old => old.filter(message => message.id !== studentMessage.id && message.id !== tutorMessage.id));
        setDraft(text);
        setError(controller.signal.aborted ? "Réponse arrêtée. Tu peux renvoyer ta question." : cause instanceof Error ? cause.message : "Le tuteur est indisponible.");
      }
    } finally {
      if (request.current === controller) { request.current = null; setBusy(false); }
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void send(draft); }
  function reset() {
    const active = request.current; request.current = null; active?.abort();
    setBusy(false); setMessages([]); setTopic(undefined); setDraft(""); setError("");setSaveNotice("");conversationId.current=null;
  }
  function changeMode(next: "preview" | "live") {
    if (next === mode) return;
    reset(); setMode(next); setAccessCode("");
  }
  return (
    <div className="workspace">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark" aria-hidden="true">N</span><div><strong>net<span>learn.</span></strong><small>RÉSEAUX INFORMATIQUES</small></div></div>
        <button className="new-chat" onClick={reset}><span aria-hidden="true">＋</span> Nouvelle conversation</button>
        <nav aria-label="Notions disponibles">
          <p className="nav-label">NOTIONS À DÉCOUVRIR</p>
          {lessons.map(item => <button key={item.id} className={topic === item.id ? "topic active" : "topic"} disabled={busy} onClick={() => void send(item.prompt)} aria-pressed={topic === item.id}><span className="topic-dot" aria-hidden="true"/>{item.title}<span className="topic-arrow" aria-hidden="true">›</span></button>)}
        </nav>
        <div className="side-note"><span className="status-dot"/> {mode === "preview" ? "Aperçu local" : "Mode IA privé"}<br/><small>{mode === "preview" ? "Sans compte et sans clé API." : "Réponses générées par OpenAI."}</small></div>
      </aside>
      <main className="main">
        <header className="topbar"><div><span className="eyebrow">ESPACE D’APPRENTISSAGE</span><h1>Tuteur réseau</h1></div><div className="header-actions"><Link className="curriculum-link" href="/curriculum">Cours</Link><div className="language" role="group" aria-label="Langue des explications"><button aria-pressed={language === "fr"} className={language === "fr" ? "selected" : ""} onClick={() => setLanguage("fr")}>Français</button><button aria-pressed={language === "darija"} className={language === "darija" ? "selected" : ""} onClick={() => setLanguage("darija")}>Darija</button></div></div></header>
        <div className="mode-bar"><div className="mode-switch" role="group" aria-label="Mode du tuteur"><button className={mode === "preview" ? "selected" : ""} aria-pressed={mode === "preview"} onClick={() => changeMode("preview")}>Aperçu local</button><button className={mode === "live" ? "selected" : ""} aria-pressed={mode === "live"} onClick={() => changeMode("live")}>Tuteur IA</button></div>{mode === "live" && <label className="access-label">Code d’accès privé<input type="password" autoComplete="off" maxLength={128} value={accessCode} onChange={e => setAccessCode(e.target.value)} placeholder="Code d’accès" disabled={busy}/></label>}<small>Changer de mode démarre une nouvelle conversation.</small><Link className="labs-link" href="/labs">Laboratoire ↗</Link><Link className="curriculum-link" href="/assessment">Entraînement ↗</Link><Link className="account-link" href="/account">Mon espace</Link></div>
        <section className="chat" aria-label="Conversation">
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="hero-icon" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M32 18v12M12 46v-8h40v8M32 30v16"/><rect x="22" y="6" width="20" height="14" rx="4"/><rect x="4" y="46" width="16" height="12" rx="3"/><rect x="24" y="46" width="16" height="12" rx="3"/><rect x="44" y="46" width="16" height="12" rx="3"/></svg></div>
              <h2>Comprends les réseaux,<br/><em>à ton rythme.</em></h2>
              <p>Explore une notion en français ou en darija. Demande une définition, un exemple ou une explication plus simple.</p>
              <div className="suggestions">{lessons.map((item, index) => <button key={item.id} disabled={busy} onClick={() => void send(item.prompt)}><span className="lesson-symbol" aria-hidden="true">{["◎", "↔", "⇄", "▣"][index]}</span><strong>{item.title}</strong><span aria-hidden="true">↗</span></button>)}</div>
            </div>
          ) : <div className="messages" role="log" aria-label="Historique de conversation" aria-live="polite">{messages.map(message => <article key={message.id} className={"message " + message.role}><div className="message-author">{message.role === "tutor" ? mode === "live" ? "NetLEARN · IA" : "NetLEARN · Démo" : "Toi"}</div><div className="message-text">{message.role === "tutor" && mode === "live" ? message.text ? <div className="markdown"><ReactMarkdown remarkPlugins={[remarkGfm]} skipHtml disallowedElements={["img", "a"]} unwrapDisallowed>{message.text}</ReactMarkdown></div> : <span role="status">Le tuteur prépare sa réponse…</span> : message.text}</div>{message.references && message.text && <details className="message-references"><summary>Références du cours ({message.references.length})</summary><ul>{message.references.map(ref => <li key={ref}><a href={sources[ref].url} target="_blank" rel="noreferrer">{sources[ref].title}</a></li>)}</ul><small>Sources de contexte sélectionnées, pas validation de chaque phrase générée.</small></details>}</article>)}<div ref={end}/></div>}
        </section>
        <footer className="composer-area">
          {memory.snapshot&&<div className="memory-save">{memory.snapshot.memory.preferences.saveConversations?<button disabled={busy||memory.busy||messages.length===0} onClick={()=>void saveConversation()}>Sauvegarder la conversation</button>:<Link className="account-link" href="/account">Activer la mémoire</Link>}{saveNotice&&<span role="status">{saveNotice}</span>}{memory.error&&<span role="alert">{memory.error}</span>}</div>}
          {(topic || (mode === "live" && messages.length > 0)) && <div className="quick-actions"><button disabled={busy} onClick={() => void send("Mfhmtch")}>Simplifier</button><button disabled={busy} onClick={() => void send("Donne un exemple")}>Un exemple</button><button disabled={busy} onClick={() => void send("Donne une définition")}>Définition d’examen</button></div>}
          {error && <p className="error-message" role="alert">{error}</p>}
          <form onSubmit={submit} className="composer"><label className="sr-only" htmlFor="question">Ta question</label><textarea id="question" rows={2} maxLength={1000} value={draft} onChange={event => setDraft(event.target.value)} disabled={busy} placeholder={language === "fr" ? "Pose une question sur les réseaux…" : "Sowel 3la les réseaux…"} />{busy ? <button type="button" onClick={() => request.current?.abort()} aria-label="Arrêter la réponse">■</button> : <button type="submit" disabled={!draft.trim()} aria-label="Envoyer la question">↑</button>}</form>
          <p className="disclaimer">{mode === "preview" ? "Démonstration Phase 0 · Réponses préparées, sans IA. Sauvegarde uniquement sur demande." : "Mode IA privé · Tes messages sont envoyés à OpenAI. Ne partage pas de données sensibles. Sauvegarde uniquement sur demande."}</p>
        </footer>
      </main>
    </div>
  );
}
