import type { Edge, Node, Step } from "./model";
export type Topology = "star"|"hierarchical"|"mesh"|"ring"|"bus";
type Link = { from:string; to:string };
const pc=(id:string,x:number,y:number):Node=>({id,label:"PC "+id,kind:"pc",x,y});
const sw=(id:string,label:string,x:number,y:number,kind:"switch"|"bus"="switch"):Node=>({id,label,kind,x,y});
export function topologyGraph(topology:Topology):{nodes:Node[];links:Link[];failure:{node?:string;link?:Link}} {
  const nodes=[pc("A",85,65),pc("B",515,65),pc("C",515,255),pc("D",85,255)];
  const pairs=(items:string[][]):Link[]=>items.map(([from,to])=>({from,to}));
  if(topology==="star") return {nodes:[...nodes,sw("S","Switch",300,160)],links:pairs([["A","S"],["B","S"],["C","S"],["D","S"]]),failure:{node:"S"}};
  if(topology==="hierarchical") return {nodes:[...nodes,sw("S1","Switch 1",200,160),sw("S2","Switch 2",400,160),sw("S0","Cœur",300,40)],links:pairs([["A","S1"],["D","S1"],["B","S2"],["C","S2"],["S1","S0"],["S2","S0"]]),failure:{node:"S0"}};
  if(topology==="mesh") return {nodes,links:pairs([["A","B"],["A","C"],["A","D"],["B","C"],["B","D"],["C","D"]]),failure:{link:{from:"A",to:"C"}}};
  if(topology==="ring") return {nodes,links:pairs([["A","B"],["B","C"],["C","D"],["D","A"]]),failure:{link:{from:"B",to:"C"}}};
  return {nodes:[pc("A",85,65),pc("B",228,65),pc("C",372,65),pc("D",515,65),sw("S","Bus partagé",300,200,"bus")],links:pairs([["A","S"],["B","S"],["C","S"],["D","S"]]),failure:{node:"S"}};
}
const sameLink=(a:Link,b:Link)=>a.from===b.from&&a.to===b.to || a.from===b.to&&a.to===b.from;
export function pathBetween(nodes:readonly Node[], links:readonly Link[], from:string,to:string):string[] {
  const enabled=new Set(nodes.filter(n=>!n.failed).map(n=>n.id));
  if(!enabled.has(from)||!enabled.has(to)) return [];
  const queue=[[from]],seen=new Set([from]);
  while(queue.length) {
    const path=queue.shift()!,last=path.at(-1)!;
    if(last===to) return path;
    for(const link of links) {
      const next=link.from===last?link.to:link.to===last?link.from:undefined;
      if(next&&enabled.has(next)&&!seen.has(next)){seen.add(next);queue.push([...path,next]);}
    }
  }
  return [];
}
export function topologySteps(topology:Topology, fail:boolean):Step[] {
  const graph=topologyGraph(topology);
  const affectedNodes=graph.nodes.map(n=>({...n,failed:fail&&n.id===graph.failure.node}));
  const working=graph.links.filter(l=>!(fail&&graph.failure.link&&sameLink(l,graph.failure.link)));
  const path=pathBetween(affectedNodes,working,"A","C");
  const edges=graph.links.map((l):Edge=>{
    if(fail&&(graph.failure.node===l.from||graph.failure.node===l.to||graph.failure.link&&sameLink(l,graph.failure.link)))return {...l,state:"failed"};
    const i=path.findIndex((id,index)=>index<path.length-1&&sameLink(l,{from:id,to:path[index+1]}));
    return i>=0?{from:path[i],to:path[i+1],state:"flow"}:{...l,state:"idle"};
  });
  return [
    {title:"Structure du réseau",explanation:{fr:"Les liens montrent la topologie physique simplifiée. PC A cherche à atteindre PC C.",darija:"Had les liens kaybeyno structure simplifiée. PC A bgha ywsel l PC C."},nodes:graph.nodes,edges:graph.links.map(l=>({...l,state:"idle"}))},
    {title:fail?"Panne simulée":"Chemin disponible",explanation:{fr:path.length?"Un chemin physique reste disponible de A à C. Dans un vrai réseau, des équipements et protocoles adaptés doivent permettre son utilisation.":"Aucun chemin physique ne relie A à C dans ce scénario.",darija:path.length?"Mazal kayn chemin physique mn A l C. F réseau réel khas protocoles w équipements adaptés.":"Ma b9a ta chemin physique mn A l C."},nodes:affectedNodes,edges,outcome:path.length?"Chemin physique : "+path.join(" → "):"Aucun chemin physique"}
  ];
}
