import type { MacEntry, Node, Edge, Step } from "./model";
export type Port = { id: string; mac: string; vlan: number; enabled: boolean };
export type Frame = { ingress: string; source: string; destination: string };
export type SwitchResult = { table: MacEntry[]; ports: string[]; decision: "known" | "flood" | "broadcast" | "filtered" | "invalid" };
export const BROADCAST = "ff:ff:ff:ff:ff:ff";
const isMac = (value: string) => /^(?:[\da-f]{2}:){5}[\da-f]{2}$/i.test(value);
const isUnicast = (value: string) => isMac(value) && (parseInt(value.slice(0, 2), 16) & 1) === 0;
export const hosts: readonly Port[] = [
  { id:"A", mac:"02:00:00:00:00:0a", vlan:10, enabled:true },
  { id:"B", mac:"02:00:00:00:00:0b", vlan:10, enabled:true },
  { id:"C", mac:"02:00:00:00:00:0c", vlan:10, enabled:true },
  { id:"D", mac:"02:00:00:00:00:0d", vlan:10, enabled:true }
];
export function hubForward(ports: readonly Port[], ingress: string): string[] {
  if (!ports.some(p => p.id === ingress && p.enabled)) return [];
  return ports.filter(p => p.enabled && p.id !== ingress).map(p => p.id);
}
// Educational L2 access-port model: one VLAN per port, no STP/ACL/aging/trunks.
export function switchFrame(ports: readonly Port[], prior: readonly MacEntry[], frame: Frame): SwitchResult {
  const ingress = ports.find(port => port.enabled && port.id === frame.ingress);
  const source = frame.source.toLowerCase(), destination = frame.destination.toLowerCase();
  if (!ingress || !isUnicast(source) || !isMac(destination) || (!isUnicast(destination) && destination !== BROADCAST))
    return { table: [...prior], ports: [], decision:"invalid" };
  const table = prior.filter(entry => !(entry.vlan === ingress.vlan && entry.mac.toLowerCase() === source));
  table.push({mac:source,port:ingress.id,vlan:ingress.vlan});
  const eligible = ports.filter(port => port.enabled && port.vlan === ingress.vlan && port.id !== ingress.id);
  if (destination === BROADCAST) return {table,ports:eligible.map(p=>p.id),decision:"broadcast"};
  const known = table.find(entry => entry.vlan === ingress.vlan && entry.mac.toLowerCase() === destination);
  if (known && known.port === ingress.id) return {table,ports:[],decision:"filtered"};
  if (known && eligible.some(port => port.id === known.port)) return {table,ports:[known.port],decision:"known"};
  return {table,ports:eligible.map(p=>p.id),decision:"flood"};
}
const positions = [{x:90,y:65},{x:510,y:65},{x:90,y:255},{x:510,y:255}];
export function lanNodes(ports: readonly Port[], mode: "hub" | "switch", showVlan=false): Node[] {
  return [{id:"center",label:mode === "hub" ? "Hub" : "Switch",kind:mode,x:300,y:160},
    ...ports.map((p,i): Node => ({id:p.id,label:"PC "+p.id,kind:"pc",...positions[i],detail:showVlan ? "VLAN "+p.vlan : "Port "+p.id,failed:!p.enabled}))];
}
function lanEdges(ports: readonly Port[], ingress?: string, destinations: readonly string[]=[], vlanIsolation=false): Edge[] {
  const source = ports.find(p=>p.id===ingress);
  return ports.map(p => p.id === ingress ? {from:p.id,to:"center",state:"flow"} :
    {from:"center",to:p.id,state:destinations.includes(p.id) ? "flow" : vlanIsolation && source && p.vlan !== source.vlan ? "blocked" : "idle"});
}
function desc(title: string, fr: string, darija: string, nodes: Node[], edges: Edge[], outcome?: string, table?: MacEntry[]): Step {
  return {title,explanation:{fr,darija},nodes,edges,outcome,table};
}
export function hubSwitchSteps(mode: "hub"|"switch", target: "B"|"C"|"D", warm: boolean): Step[] {
  const destination = hosts.find(p=>p.id===target)!;
  const prior = warm ? [{mac:destination.mac,port:target,vlan:10}] : [];
  const result = switchFrame(hosts,prior,{ingress:"A",source:hosts[0].mac,destination:destination.mac});
  const outputs = mode==="hub" ? hubForward(hosts,"A") : result.ports;
  const nodes=lanNodes(hosts,mode);
  const table=mode==="switch" ? prior : undefined;
  return [
    desc("Réseau prêt","PC A veut communiquer avec PC "+target+". "+(mode==="hub"?"Le hub ne contient pas de table MAC.":warm?"Le switch connaît déjà le port du destinataire.":"La table MAC est vide."),"PC A bgha yseft l PC "+target+". "+(mode==="hub"?"Hub ma 3andouch table MAC.":warm?"Switch 3aref port dyal destination.":"Table MAC khawya."),nodes,lanEdges(hosts),undefined,table),
    desc("Réception à l'entrée",mode==="hub"?"Le signal arrive au hub. Il ne lit pas la destination MAC.":"Le switch reçoit la trame et apprend la MAC source de PC A sur le port A.",mode==="hub"?"Signal wsel l hub, ma kay9rach MAC destination.":"Switch kayt3ellem MAC source dyal PC A f port A.",nodes,lanEdges(hosts,"A"),undefined,mode==="switch"?result.table:undefined),
    desc("Transmission",mode==="hub"?"Le hub répète le signal vers tous les autres ports actifs. Les autres PC voient le signal, même s'ils ne sont pas destinataires.":result.decision==="known"?"La destination est connue : la trame unicast sort uniquement du port "+target+".":"Destination inconnue : le switch diffuse la trame sur les autres ports du même VLAN.",mode==="hub"?"Hub kay3awed signal l ga3 les ports lokhrin.":result.decision==="known"?"MAC destination ma3roufa: ghir port "+target+" kayst9bel trame.":"MAC destination majhoola: switch kaydir flooding f même VLAN.",nodes,lanEdges(hosts,"A",outputs),"Ports de sortie : "+outputs.join(", "),mode==="switch"?result.table:undefined)
  ];
}
export function macLearningSteps(): Step[] {
  const nodes=lanNodes(hosts,"switch");
  const first=switchFrame(hosts,[],{ingress:"A",source:hosts[0].mac,destination:hosts[2].mac});
  const reply=switchFrame(hosts,first.table,{ingress:"C",source:hosts[2].mac,destination:hosts[0].mac});
  const next=switchFrame(hosts,reply.table,{ingress:"A",source:hosts[0].mac,destination:hosts[2].mac});
  return [
    desc("Table MAC vide","Le switch ne connaît aucun port associé aux MAC des PC.","Switch mazal ma 3aref ta MAC.",nodes,lanEdges(hosts),"0 entrée",[]),
    desc("Première trame : A → C","Le switch apprend A à partir de la MAC source. C est inconnu : flooding vers B, C et D.","Kay7fed MAC source A. C majhool, flooding l B, C w D.",nodes,lanEdges(hosts,"A",first.ports),"Flooding : "+first.ports.join(", "),first.table),
    desc("Réponse : C → A","La réponse de C apprend son port au switch. A est déjà connu : seul le port A reçoit la trame.","C kayjawb, switch kayt3ellem MAC C. A ma3rouf, ghir port A.",nodes,lanEdges(hosts,"C",reply.ports),"Unicast connu : "+reply.ports.join(", "),reply.table),
    desc("Nouvelle trame : A → C","Les deux MAC sont connues. La nouvelle trame unicast est transmise uniquement au port C.","Daba A w C ma3roufin. Trame jdida A l C katmchi ghir port C.",nodes,lanEdges(hosts,"A",next.ports),"Unicast connu : "+next.ports.join(", "),next.table)
  ];
}
export function vlanSteps(same: boolean): Step[] {
  const ports=hosts.map(p=>({...p,vlan:p.id==="A" || p.id==="C" || (p.id==="B" && same) ? 10 : 20}));
  const nodes=lanNodes(ports,"switch",true);
  const result=switchFrame(ports,[],{ingress:"A",source:hosts[0].mac,destination:hosts[1].mac});
  const reached=result.ports.includes("B");
  return [
    desc("Deux VLAN sur un switch","A et C sont dans le VLAN 10. B est dans le VLAN "+(same?10:20)+", D dans le VLAN 20. Aucun routeur n'est configuré.","A w C f VLAN 10, B f VLAN "+(same?10:20)+", D f VLAN 20. Ma kaynch routage.",nodes,lanEdges(ports),undefined,[]),
    desc("A émet une trame vers B","Le switch apprend la MAC de A dans le VLAN 10. La destination est inconnue dans ce domaine.","Switch kayt3ellem MAC A f VLAN 10. Destination majhoola f had VLAN.",nodes,lanEdges(ports,"A"),undefined,result.table),
    desc("Le VLAN limite le flooding",reached?"B reçoit la trame car son port appartient au VLAN 10. D n'en reçoit pas.":"Le switch ne transmet pas la trame au port B dans le VLAN 20. Il faudrait une communication IP avec une fonction de routage et une politique appropriée pour joindre un autre VLAN.",reached?"B f VLAN 10, kayst9bel trame. D f VLAN 20 ma kayst9belhach.":"B f VLAN 20, trame ma katslch lih. Bach réseaux IP yhadro khas routage w règles autorisées.",nodes,lanEdges(ports,"A",result.ports,true),reached?"B reçoit la trame":"B ne reçoit pas la trame",result.table)
  ];
}
