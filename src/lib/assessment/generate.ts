import { calculateIPv4Subnet } from "../knowledge/subnet";
import { conceptById } from "../knowledge/curriculum";
import { choice, integer, questionBank, short } from "./bank";
import type { Assessment, AssessmentMode, Question } from "./model";
export type CaseId="campus"|"addressing"|"switching";
export const cases=[{id:"campus",title:"Réseau d’un campus"},{id:"addressing",title:"Plan d’adressage IPv4"},{id:"switching",title:"Incident de commutation"}] as const;
// Seeded pseudo-random selection: reproducible, not a security feature.
function random(seed:number) {let state=seed>>>0;return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};}
function shuffle<T>(values:readonly T[],rng:()=>number):T[]{const result=[...values];for(let i=result.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}
function arrange(questions:readonly Question[],rng:()=>number):Question[]{return questions.map(q=>({...q,criteria:q.criteria.map(c=>c.answer.kind==="choice"?{...c,answer:{...c.answer,options:shuffle(c.answer.options,rng)}}:c)}));}
const fromBank=(id:string)=>{const q=questionBank.find(q=>q.id===id);if(!q)throw new Error("Unknown question "+id);return q;};
function caseStudy(id:CaseId,seed:number):Assessment {
 const rng=random(seed),pick=(min:number,max:number)=>min+Math.floor(rng()*(max-min+1));
 if(id==="campus"){
  const a=pick(18,32),b=pick(12,24),c=pick(16,40);
  return {id:"campus-"+seed,mode:"case",title:"Étude de cas — Réseau d’un campus",context:`Un établissement possède trois salles : A (${a} PC), B (${b} PC) et C (${c} PC). Chaque PC est relié à son switch d’accès, et les trois switches d’accès rejoignent un switch central. Deux bâtiments sont à 600 m l’un de l’autre. L’établissement veut relier plusieurs réseaux IP et maintenir la communication en cas de panne du cœur. Tous les calculs concernent uniquement les PC.`,questions:[
   {id:"campus-count",concept:"network-basics",prompt:"Inventaire des PC",criteria:[integer("a","Total des PC",a+b+c,`${a} + ${b} + ${c} = ${a+b+c}.`,`Jme3 les PC dyal 3 salles: ${a+b+c}.`)]},
   fromBank("topology-core"),{...fromBank("star-center"),prompt:"Dans la salle A, tous les PC sont reliés à un seul switch d’accès."},fromBank("fiber"),fromBank("router-layer"),
   {id:"campus-redundancy",concept:"redundancy-stp",prompt:"Le cœur doit être redondant.",criteria:[choice("a","Quelle solution réduit le point de défaillance unique ?","Prévoir un cœur redondant et des chemins de secours",["Ajouter uniquement des PC","Augmenter la vitesse d’un seul switch"],"La redondance réduit la dépendance à un seul équipement ; elle exige une configuration adaptée.","Khas cœur de secours w chemins alternatifs, mconfigurin mzyan."),choice("b","Que faut-il prévoir pour des liens Ethernet de secours susceptibles de boucler ?","Une conception sans boucle, par exemple STP/RSTP si adapté",["Aucun protocole","Un hub sur chaque port"],"La redondance L2 doit éviter les boucles.","Redondance L2 khas design bla boucles.") ]},
   {id:"campus-mac",concept:"ethernet-mac",prompt:"Le switch utilise des identifiants MAC Ethernet EUI-48.",criteria:[integer("a","Longueur d’une MAC en octets",6,"48 bits / 8 = 6.","48 bits = 6 octets.")]}
  ]};
 }
 if(id==="addressing"){
  const net=pick(1,200),prefix=[25,26,27][pick(0,2)],size=2**(32-prefix),block=pick(0,256/size-1),offset=block*size+pick(1,size-2);
  const cidr=`192.168.${net}.${offset}/${prefix}`,s=calculateIPv4Subnet(cidr)!;
  const detail=`Bloc de ${size} adresses : du ${s.first} au ${s.last}. Le premier et le dernier sont réservés au réseau et au broadcast dans ce scénario.`;
  const dj=`Bloc fih ${size} adresses, mn ${s.first} l ${s.last}. L’awla réseau, lakhra broadcast.`;
  return {id:"addressing-"+seed,mode:"case",title:"Étude de cas — Plan d’adressage",context:`Un technicien configure un poste avec ${cidr} dans un sous-réseau IPv4 classique de type LAN. Le serveur DHCP est disponible sur le réseau. Le poste doit résoudre un nom de domaine et communiquer avec un réseau distant via une passerelle. Utilise des adresses décimales pointées sans préfixe dans les réponses d’adresse.`,questions:[
   {id:"address-calc",concept:"subnetting",prompt:"Calcule le sous-réseau.",criteria:[
    short("mask","Masque décimal",s.mask,[],detail+" Le masque est "+s.mask+".",dj+" Masque "+s.mask+"."),
    short("network","Adresse réseau",s.first,[],detail,dj),
    short("broadcast","Adresse broadcast",s.broadcast!,[],detail,dj),
    integer("total","Nombre total d’adresses",s.size,`2^(32−${prefix}) = ${size}.`,`2 puissance ${32-prefix} = ${size}.`),
    integer("hosts","Nombre d’hôtes conventionnels",s.usableCount,`${size} − 2 = ${s.usableCount}.`,`${size} na9s 2 = ${s.usableCount}.`),
    short("first","Premier hôte",s.firstHost,[],detail,dj),
    short("last","Dernier hôte",s.lastHost,[],detail,dj)
   ]},fromBank("dhcp-ip"),fromBank("dns-name"),{id:"address-gateway",concept:"routing",prompt:"Le poste envoie un paquet à un réseau IP distant.",criteria:[choice("a","À quel équipement local remet-il la trame si une route par défaut appropriée est configurée ?","La passerelle (routeur)",["Le serveur DNS dans tous les cas","Tous les PC du LAN"],"La passerelle est le prochain saut pour cette route.","Passerelle hiya prochain saut f had route.")]}
  ]};
 }
 return {id:"switching-"+seed,mode:"case",title:"Étude de cas — Incident de commutation",context:"Quatre PC A, B, C et D sont raccordés à un switch Ethernet. A, B et C appartiennent au VLAN 10 ; D est dans le VLAN 20. Au départ, la table MAC est vide. Les ports sont actifs et aucun routage inter-VLAN n’est configuré. Une trame unicast de A vers B arrive au switch.",questions:[
  {id:"incident-first",concept:"mac-learning",prompt:"Première trame de A.",criteria:[
   choice("source","MAC apprise à la réception","MAC de A",["MAC de B","MAC de D"],"Le switch apprend l’adresse source.","Switch kayt3ellem MAC source."),
   choice("flood","Ports de sortie","B et C",["B, C et D","B uniquement","A, B et C"],"Destination inconnue : flooding dans le VLAN 10, hors entrée.","B majhoola: flooding f VLAN 10 bla port A."),
   choice("next","Après la réponse de B, où sort le prochain unicast A → B ?","Port B",["Tous les ports","Port C"],"La réponse apprend la MAC de B ; la destination est maintenant connue.","Réponse kat3ellem MAC B, daba ghir port B.")
  ]},fromBank("vlan-boundary"),fromBank("vlan-route"),fromBank("hub-known"),fromBank("fcs-store"),fromBank("fcs-cut"),fromBank("mac-size")
 ]};
}
export function createAssessment({mode,seed,concepts,caseId="campus",previousIds=[]}:{mode:AssessmentMode;seed:number;concepts?:readonly string[];caseId?:CaseId;previousIds?:readonly string[]}):Assessment {
 const rng=random(seed);
 if(mode==="case"){const result=caseStudy(caseId,seed);return {...result,questions:arrange(result.questions,rng)};}
 const valid=concepts?.filter(id=>conceptById.has(id));
 const pool=questionBank.filter(q=>!valid?.length||valid.includes(q.concept));
 const groups=[...new Set(pool.map(q=>q.concept))];
 const selected=shuffle(groups,rng).slice(0,mode==="exam"?10:5).map(id=>{
  const group=pool.filter(q=>q.concept===id),fresh=group.filter(q=>!previousIds.includes(q.id));return shuffle(fresh.length?fresh:group,rng)[0];
 });
 return {id:mode+"-"+seed,mode,title:mode==="exam"?"Examen blanc — entraînement":"Quiz d’entraînement",questions:arrange(selected,rng)};
}
