"use client";
import Link from "next/link";
import {useEffect,useRef,useState} from "react";
import {conceptById} from "@/lib/knowledge/curriculum";
import {defaultPreferences,type Preferences} from "@/lib/student/model";
import {notifyAccountChange,useStudentMemory} from "./useStudentMemory";
export function StudentAccount({confirmation}:{confirmation?:"confirmed"|"failed"}){
 const memory=useStudentMemory();
 const [configured,setConfigured]=useState<boolean|null>(null),[authAccount,setAuthAccount]=useState<{id:string;email:string}|null>(null);
 const [email,setEmail]=useState(""),[password,setPassword]=useState(""),[authBusy,setAuthBusy]=useState(false);
 const [notice,setNotice]=useState(confirmation==="confirmed"?"Lien de confirmation traité. Vérifie l’état de ton compte ci-dessous.":confirmation==="failed"?"Le lien de confirmation est invalide ou expiré.":"");
 const authCheck=useRef(0);
 const [error,setError]=useState(""),[prefs,setPrefs]=useState<Preferences>(defaultPreferences),[clearConfirm,setClearConfirm]=useState(false);
 async function checkAuth(){
  const turn=++authCheck.current;
  try{const r=await fetch("/api/account",{cache:"no-store"});if(!r.ok)throw new Error();const data=await r.json();if(authCheck.current===turn){setConfigured(data.configured);setAuthAccount(data.account);}}
  catch{if(authCheck.current===turn){setAuthAccount(null);setError("L’authentification est indisponible.");}}
 }
 useEffect(()=>{
  void checkAuth();
  const refresh=()=>{setAuthAccount(null);void checkAuth();};
  window.addEventListener("focus",refresh);window.addEventListener("netlearn-account-change",refresh);
  const channel=typeof BroadcastChannel!=="undefined"?new BroadcastChannel("netlearn-account-change"):null;
  if(channel)channel.onmessage=refresh;
  return()=>{authCheck.current++;window.removeEventListener("focus",refresh);window.removeEventListener("netlearn-account-change",refresh);channel?.close();};
 },[]);
 useEffect(()=>{if(memory.snapshot)setPrefs(memory.snapshot.memory.preferences);else setPrefs(defaultPreferences);},[memory.snapshot]);
 async function auth(type:"signIn"|"signUp"|"signOut"){
  setAuthBusy(true);setError("");setNotice("");
  try{
   const response=await fetch("/api/account",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(type==="signOut"?{type}:{type,email:email.trim(),password})});
   const data=await response.json();if(!response.ok){setError(data.message??"Authentification impossible.");return;}
   setPassword("");setEmail("");setClearConfirm(false);notifyAccountChange();await checkAuth();await memory.reload();
   setNotice(type==="signOut"?"Déconnexion réussie.":data.confirmationRequired?"Vérifie ta boîte e-mail pour confirmer ton compte (dans ce navigateur).":"Connexion réussie.");
  }catch{setError("Authentification indisponible.");}finally{setAuthBusy(false);}
 }
 const snapshot=memory.snapshot;const account=snapshot?.account??authAccount;
 return <main className="account-page">
  <header className="library-top"><nav className="lab-nav" aria-label="Navigation"><Link href="/" className="library-back">← Tuteur</Link><Link href="/curriculum" className="library-back">Cours</Link><Link href="/assessment" className="library-back">Entraînement</Link></nav></header>
  <div className="library-heading"><h1>Mon espace étudiant</h1><p>Garde tes conversations, préférences et résultats privés. Tu choisis ce que NetLEARN conserve.</p></div>
  {notice&&<p role="status" className="account-notice">{notice}</p>}{(error||memory.error)&&<p role="alert" className="error-message">{error||memory.error}</p>}
  {configured===null?<section className="account-card"><p>Vérification du service…</p><button className="account-secondary" onClick={()=>void checkAuth()}>Réessayer</button></section>:!configured?<section className="account-card"><h2>Comptes non configurés</h2><p>Le tuteur, les cours, les simulations et les exercices restent disponibles sans compte. L’historique n’est pas sauvegardé.</p><Link className="ask-tutor" href="/">Revenir au tuteur</Link></section>:!account?<section className="account-card"><h2>Connexion ou inscription</h2><form className="account-form" onSubmit={e=>{e.preventDefault();void auth("signIn");}}>
   <label>Adresse e-mail<input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/></label>
   <label>Mot de passe<input type="password" required minLength={8} maxLength={128} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)}/></label>
   <div className="account-actions"><button className="assessment-primary" disabled={authBusy} type="submit">Se connecter</button><button className="account-secondary" disabled={authBusy||!email||password.length<8} type="button" onClick={()=>void auth("signUp")}>Créer un compte</button></div>
  </form><p className="account-muted">Une confirmation e-mail peut être nécessaire. Aucune sauvegarde d’apprentissage n’est activée à l’inscription.</p></section>:<>
   <section className="account-card account-session"><div><h2>Compte connecté</h2><p>{account.email||"Étudiant"}</p></div><button className="account-secondary" disabled={authBusy} onClick={()=>void auth("signOut")}>Se déconnecter</button></section>
   {!snapshot?<section className="account-card"><p>Ton compte est connecté, mais la mémoire est indisponible.</p><button className="account-secondary" onClick={()=>void memory.reload()}>Réessayer</button></section>:<>
    <section className="account-card"><h2>Préférences et consentement</h2><form className="account-form" onSubmit={e=>{e.preventDefault();void memory.mutate({type:"preferences",preferences:prefs}).then(ok=>{if(ok)setNotice("Préférences enregistrées.");});}}>
     <label>Langue préférée<select value={prefs.language} onChange={e=>setPrefs(p=>({...p,language:e.target.value as Preferences["language"]}))}><option value="fr">Français</option><option value="darija">Darija</option></select></label>
     <label className="account-check"><input type="checkbox" checked={prefs.saveConversations} onChange={e=>setPrefs(p=>({...p,saveConversations:e.target.checked}))}/> Autoriser la sauvegarde manuelle de mes conversations</label>
     <label className="account-check"><input type="checkbox" checked={prefs.saveLearning} onChange={e=>setPrefs(p=>({...p,saveLearning:e.target.checked}))}/> Autoriser la sauvegarde de mes exercices et visites de cours</label>
     <p className="account-muted">Désactiver une catégorie et enregistrer efface ses données actives. Les sauvegardes ne signifient pas une autorisation d’envoyer automatiquement ton ancien historique à l’IA.</p>
     <button className="assessment-primary" disabled={memory.busy}>Enregistrer les préférences</button>
    </form></section>
    <section className="account-card"><h2>Conversations ({snapshot.memory.conversations.length})</h2>{snapshot.memory.conversations.length===0?<p>Aucune conversation sauvegardée.</p>:<div className="account-records">{snapshot.memory.conversations.map(c=><article key={c.id}><div><strong>{c.messages[0].text.slice(0,80)}</strong><small>{c.mode==="live"?"Tuteur IA":"Aperçu local"} · {c.language==="fr"?"Français":"Darija"} · {new Date(c.updatedAt).toLocaleDateString("fr-FR")}</small></div><div className="account-actions"><Link className="account-secondary" href={`/?resume=${c.id}`}>Reprendre</Link><button className="account-delete" disabled={memory.busy} onClick={()=>void memory.mutate({type:"deleteConversation",id:c.id})}>Supprimer</button></div></article>)}</div>}</section>
    <section className="account-card"><h2>Résultats d’entraînement ({snapshot.memory.practice.length})</h2><p className="account-muted">Scores formatifs, pas des preuves de maîtrise ou notes officielles.</p>{snapshot.memory.practice.length===0?<p>Aucun résultat sauvegardé.</p>:<div className="account-records">{snapshot.memory.practice.map(p=><article key={p.id}><div><strong>{p.score.toLocaleString("fr-FR")} / {p.scale} · {p.mode==="case"?"Étude de cas":p.mode==="exam"?"Examen blanc":"Quiz"}</strong><small>{new Date(p.createdAt).toLocaleDateString("fr-FR")} · {p.earned}/{p.possible} points</small><small>{p.concepts.map(c=>conceptById.get(c.concept)?.title).join(" · ")}</small></div><button className="account-delete" disabled={memory.busy} onClick={()=>void memory.mutate({type:"deletePractice",id:p.id})}>Supprimer</button></article>)}</div>}</section>
    <section className="account-card"><h2>Notions visitées ({snapshot.memory.visits.length})</h2><p className="account-muted">Une visite enregistrée ne prouve pas la compréhension.</p>{snapshot.memory.visits.length?<ul>{snapshot.memory.visits.map(v=><li key={v.concept}><Link href={`/?concept=${v.concept}`}>{conceptById.get(v.concept)?.title}</Link> · {new Date(v.visitedAt).toLocaleDateString("fr-FR")}</li>)}</ul>:<p>Aucune visite enregistrée.</p>}</section>
    <section className="account-card"><h2>Effacer ma mémoire</h2><p>Supprime conversations, visites, résultats et préférences enregistrés. Ton compte reste actif. Les sauvegardes du fournisseur suivent sa politique de rétention.</p>{clearConfirm?<div className="account-actions"><button className="account-delete" disabled={memory.busy} onClick={()=>void memory.mutate({type:"clearMemory"}).then(ok=>{if(ok){setClearConfirm(false);setNotice("Mémoire effacée.");}})}>Confirmer l’effacement</button><button className="account-secondary" onClick={()=>setClearConfirm(false)}>Annuler</button></div>:<button className="account-delete" onClick={()=>setClearConfirm(true)}>Tout effacer</button>}</section>
   </>}
  </>}
 </main>;
}
