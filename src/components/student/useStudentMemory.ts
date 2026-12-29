"use client";
import {useCallback,useEffect,useRef,useState} from "react";
import type {StudentAction,VersionedMemory} from "@/lib/student/model";
export type StudentSnapshot=VersionedMemory&{account:{id:string;email:string}};
const CHANNEL="netlearn-account-change";
export function notifyAccountChange(){
 window.dispatchEvent(new Event(CHANNEL));
 if(typeof BroadcastChannel!=="undefined"){const channel=new BroadcastChannel(CHANNEL);channel.postMessage("changed");channel.close();}
}
export function useStudentMemory(){
 const [snapshot,setSnapshot]=useState<StudentSnapshot|null>(null);
 const [ready,setReady]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState("");
 const current=useRef<StudentSnapshot|null>(null),epoch=useRef(0),pending=useRef(false);
 const update=(next:StudentSnapshot|null)=>{current.current=next;setSnapshot(next);};
 const reload=useCallback(async()=>{
  const captured=++epoch.current;pending.current=false;setBusy(false);
  try{
   const response=await fetch("/api/student",{cache:"no-store"});
   const data=response.ok?await response.json() as StudentSnapshot:null;
   if(epoch.current===captured){update(data);setReady(true);}
  }catch{if(epoch.current===captured){update(null);setReady(true);}}
 },[]);
 useEffect(()=>{
  void reload();
  const recheck=()=>{void reload();};
  const signChange=()=>{update(null);void reload();};
  window.addEventListener("focus",recheck);window.addEventListener(CHANNEL,signChange);
  const channel=typeof BroadcastChannel!=="undefined"?new BroadcastChannel(CHANNEL):null;
  if(channel)channel.onmessage=signChange;
  return()=>{epoch.current++;pending.current=false;window.removeEventListener("focus",recheck);window.removeEventListener(CHANNEL,signChange);channel?.close();};
 },[reload]);
 async function mutate(action:StudentAction):Promise<boolean>{
  const old=current.current;if(!old||pending.current)return false;
  const captured=++epoch.current;pending.current=true;setBusy(true);setError("");
  try{
   const response=await fetch("/api/student",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({expectedSubject:old.account.id,expectedRevision:old.revision,action})});
   const data=await response.json();
   if(epoch.current!==captured)return false;
   if(!response.ok){setError(data.message??"Sauvegarde impossible.");if(response.status===409||response.status===401)await reload();return false;}
   if(data.account?.id!==old.account.id){update(null);setError("Le compte a changé.");return false;}
   update(data);return true;
  }catch{if(epoch.current===captured)setError("Sauvegarde impossible. Réessaie.");return false;}
  finally{if(epoch.current===captured){pending.current=false;setBusy(false);}}
 }
 return {snapshot,ready,busy,error,reload,mutate};
}
