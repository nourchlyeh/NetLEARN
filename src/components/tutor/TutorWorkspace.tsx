"use client";

import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { lessons } from "@/lib/pedagogy/lessons";
import { previewReply } from "@/lib/pedagogy/preview";
import type { Message, TeachingLanguage, TopicId } from "@/types/tutor";

export function TutorWorkspace() {
  const [language, setLanguage] = useState<TeachingLanguage>("fr");
  const [messages, setMessages] = useState<Message[]>([]);
  const [topic, setTopic] = useState<TopicId>();
  const [draft, setDraft] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const id = useRef(0);
  useEffect(() => { if (messages.length) end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [messages]);
  function send(value: string) {
    const text = value.trim();
    if (!text || text.length > 1000) return;
    const answer = previewReply(text, language, topic);
    const studentMessage: Message = { id: String(++id.current), role: "student", text };
    const tutorMessage: Message = { id: String(++id.current), role: "tutor", text: answer.text };
    setMessages(old => [...old, studentMessage, tutorMessage]);
    setTopic(answer.topic);
    setDraft("");
  }
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); send(draft); }
  function reset() { setMessages([]); setTopic(undefined); setDraft(""); }
  return (
    <div className="workspace">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark" aria-hidden="true">N</span><div><strong>net<span>learn.</span></strong><small>RÉSEAUX INFORMATIQUES</small></div></div>
        <button className="new-chat" onClick={reset}><span aria-hidden="true">＋</span> Nouvelle conversation</button>
        <nav aria-label="Notions disponibles">
          <p className="nav-label">NOTIONS À DÉCOUVRIR</p>
          {lessons.map(item => <button key={item.id} className={topic === item.id ? "topic active" : "topic"} onClick={() => send(item.prompt)} aria-pressed={topic === item.id}><span className="topic-dot" aria-hidden="true"/>{item.title}<span className="topic-arrow" aria-hidden="true">›</span></button>)}
        </nav>
        <div className="side-note"><span className="status-dot"/> Aperçu local<br/><small>Sans compte et sans clé API.</small></div>
      </aside>
      <main className="main">
        <header className="topbar"><div><span className="eyebrow">ESPACE D’APPRENTISSAGE</span><h1>Tuteur réseau</h1></div><div className="language" role="group" aria-label="Langue des explications"><button aria-pressed={language === "fr"} className={language === "fr" ? "selected" : ""} onClick={() => setLanguage("fr")}>Français</button><button aria-pressed={language === "darija"} className={language === "darija" ? "selected" : ""} onClick={() => setLanguage("darija")}>Darija</button></div></header>
        <section className="chat" aria-label="Conversation">
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="hero-icon" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M32 18v12M12 46v-8h40v8M32 30v16"/><rect x="22" y="6" width="20" height="14" rx="4"/><rect x="4" y="46" width="16" height="12" rx="3"/><rect x="24" y="46" width="16" height="12" rx="3"/><rect x="44" y="46" width="16" height="12" rx="3"/></svg></div>
              <h2>Comprends les réseaux,<br/><em>à ton rythme.</em></h2>
              <p>Explore une notion en français ou en darija. Demande une définition, un exemple ou une explication plus simple.</p>
              <div className="suggestions">{lessons.map((item, index) => <button key={item.id} onClick={() => send(item.prompt)}><span className="lesson-symbol" aria-hidden="true">{["◎", "↔", "⇄", "▣"][index]}</span><strong>{item.title}</strong><span aria-hidden="true">↗</span></button>)}</div>
            </div>
          ) : <div className="messages" role="log" aria-label="Historique de conversation" aria-live="polite">{messages.map(message => <article key={message.id} className={"message " + message.role}><div className="message-author">{message.role === "tutor" ? "NetLEARN · Démo" : "Toi"}</div><div className="message-text">{message.text}</div></article>)}<div ref={end}/></div>}
        </section>
        <footer className="composer-area">
          {topic && <div className="quick-actions"><button onClick={() => send("Mfhmtch")}>Simplifier</button><button onClick={() => send("Donne un exemple")}>Un exemple</button><button onClick={() => send("Donne une définition")}>Définition d’examen</button></div>}
          <form onSubmit={submit} className="composer"><label className="sr-only" htmlFor="question">Ta question</label><textarea id="question" rows={2} maxLength={1000} value={draft} onChange={event => setDraft(event.target.value)} placeholder={language === "fr" ? "Pose une question sur les réseaux…" : "Sowel 3la les réseaux…"} /><button type="submit" disabled={!draft.trim()} aria-label="Envoyer la question">↑</button></form>
          <p className="disclaimer">Démonstration Phase 0 · Réponses préparées, sans IA ni mémoire persistante.</p>
        </footer>
      </main>
    </div>
  );
}
