import type { Node, Step, PacketPart, StackRow } from "./model";

const layerInfo = [
  {number:7,title:"Application",role:"Services réseau"},
  {number:6,title:"Présentation",role:"Représentation des données"},
  {number:5,title:"Session",role:"Organisation du dialogue"},
  {number:4,title:"Transport",role:"Communication de bout en bout"},
  {number:3,title:"Réseau",role:"Adressage IP et routage"},
  {number:2,title:"Liaison",role:"Trames sur le lien local"},
  {number:1,title:"Physique",role:"Transmission des signaux"}
];
const descriptions = [
  {fr:"L’application produit les données. Les trois couches OSI supérieures décrivent des fonctions, pas nécessairement trois en-têtes séparés dans TCP/IP.",darija:"Application katwjed données. Les couches 5–7 fonctions conceptuelles, machi darori 3 en-têtes."},
  {fr:"Les fonctions de présentation organisent la représentation des données, par exemple un encodage.",darija:"Présentation katkhdem 3la format dyal données, b7al encodage."},
  {fr:"Les fonctions de session organisent le dialogue. Dans TCP/IP, ces fonctions peuvent être intégrées à l’application.",darija:"Session katnadem dialogue. F TCP/IP t9der tkoun dakhla f application."},
  {fr:"TCP ajoute ses informations de transport, notamment les ports et numéros de séquence : un segment.",darija:"TCP kayzid ports w numéros dyal séquence: segment TCP."},
  {fr:"IP ajoute son en-tête avec des adresses logiques : un paquet IP.",darija:"IP kayzid en-tête fih adresses IP: paquet."},
  {fr:"Ethernet ajoute les adresses MAC et une FCS : une trame sur le lien local.",darija:"Ethernet kayzid MAC source/destination w FCS: trame."},
  {fr:"La couche physique représente les bits par des signaux sur le support.",darija:"Physique kat7wwel bits l signaux f support."}
];
const reverseDescriptions = [
  {fr:"L’application reçoit ses données.",darija:"Application katst9bel données."},
  {fr:"Les fonctions de présentation interprètent le format reçu.",darija:"Présentation katfhem format li wsel."},
  {fr:"Les fonctions de session gèrent le dialogue de l’application.",darija:"Session katnadem dialogue dyal application."},
  {fr:"TCP traite son en-tête et remet le flux de données à l’application lorsque les conditions sont réunies.",darija:"TCP kay9ra en-tête w kayrje3 flux dyal octets l application."},
  {fr:"IP interprète son en-tête et remet le contenu au protocole de transport approprié.",darija:"IP kay9ra en-tête w kay3ti contenu l transport."},
  {fr:"Ethernet contrôle la trame reçue et transmet son contenu à la couche supérieure si elle est valide.",darija:"Ethernet kaychecki trame, ila valid kay3ti contenu l couche fo9."},
  {fr:"Le récepteur récupère les bits à partir des signaux.",darija:"Récepteur kayrje3 bits mn signaux."}
];
function packetAt(layer:number):PacketPart[] {
  if(layer===1)return [{label:"Signaux représentant les bits de la trame",kind:"signal"}];
  const packet:PacketPart[]=[{label:"Données",kind:"data"}];
  if(layer<=4)packet.unshift({label:"TCP",kind:"transport"});
  if(layer<=3)packet.unshift({label:"IP",kind:"network"});
  if(layer<=2){packet.unshift({label:"Ethernet",kind:"link"});packet.push({label:"FCS",kind:"fcs"});}
  return packet;
}
export function osiSteps(direction:"send"|"receive"):Step[] {
  const ordered=direction==="send"?layerInfo:[...layerInfo].reverse();
  return ordered.map(layer=>{
    const i=7-layer.number;
    const stack:StackRow[]=layerInfo.map(row=>({...row,active:row.number===layer.number}));
    return {title:"Couche "+layer.number+" — "+layer.title,explanation:(direction==="send"?descriptions:reverseDescriptions)[i],stack,packet:packetAt(layer.number),diagramLabel:"Exemple TCP / IP / Ethernet · "+(direction==="send"?"encapsulation":"décapsulation"),outcome:layer.number>=5?"Données":layer.number===4?"Segment TCP":layer.number===3?"Paquet IP":layer.number===2?"Trame Ethernet":"Bits / signaux"};
  });
}

export function tcpHandshakeSteps(clientISN:number, serverISN:number):Step[] {
  const clientNext=(clientISN+1)>>>0,serverNext=(serverISN+1)>>>0;
  const states=[["CLOSED","LISTEN"],["SYN-SENT","SYN-RECEIVED"],["ESTABLISHED","SYN-RECEIVED"],["ESTABLISHED","ESTABLISHED"]];
  const packets=[undefined,{from:"client",to:"server",text:"SYN · SEQ="+clientISN},{from:"server",to:"client",text:"SYN + ACK · SEQ="+serverISN+" · ACK="+clientNext},{from:"client",to:"server",text:"ACK · SEQ="+clientNext+" · ACK="+serverNext}];
  const notes=[
    {fr:"Le client est fermé ; le serveur attend une demande de connexion. Les numéros affichés sont des exemples.",darija:"Client mazal ma connectach. Serveur kaytsenna connexion. Had numéros ghir exemple."},
    {fr:"Le client envoie SYN. Le serveur reçoit la demande et passe en SYN-RECEIVED.",darija:"Client kayseft SYN. Serveur kayst9bel demande w kaywlli SYN-RECEIVED."},
    {fr:"Le serveur répond SYN-ACK : il annonce sa séquence et confirme le SYN du client. Un SYN consomme une position dans l’espace de séquence.",darija:"Serveur kayjawb SYN-ACK. Kay3ti séquence dyalo w kayconfirmi SYN dyal client b +1."},
    {fr:"Le client confirme le SYN du serveur. Après réception de l’ACK, les deux extrémités sont ESTABLISHED. Le simple ACK ne consomme pas de position de séquence.",darija:"Client kayconfirmi SYN dyal serveur. Mlli ACK ywsel, bjouj ESTABLISHED. ACK bla données ma kayzidch séquence."}
  ];
  return states.map(([c,s],i)=>{
    const nodes:Node[]=[{id:"client",label:"Client",kind:"pc",x:115,y:160,detail:c},{id:"server",label:"Serveur",kind:"server",x:485,y:160,detail:s}];
    const p=packets[i];
    return {title:["Avant la connexion","1. SYN","2. SYN + ACK","3. ACK"][i],explanation:notes[i],nodes,edges:[p?{from:p.from,to:p.to,state:"flow"}:{from:"client",to:"server",state:"idle"}],diagramLabel:p?.text,outcome:i===3?"Connexion établie":"Connexion non établie aux deux extrémités"};
  });
}

export function forwardingSteps(mode:"cut"|"store", valid:boolean):Step[] {
  const nodes:Node[]=[{id:"a",label:"PC A",kind:"pc",x:85,y:160},{id:"s",label:"Switch",kind:"switch",x:300,y:160},{id:"b",label:"PC B",kind:"pc",x:515,y:160}];
  const packet:PacketPart[]=[{label:"En-tête",kind:"link"},{label:"Données",kind:"data"},{label:"FCS",kind:"fcs"}];
  const make=(title:string,fr:string,darija:string,count:number,sending:boolean,outcome:string,blocked=false):Step=>({
    title,explanation:{fr,darija},nodes,
    edges:[{from:"a",to:"s",state:"flow"},{from:"s",to:"b",state:blocked?"blocked":sending?"flow":"idle"}],
    packet:packet.map((p,i)=>({...p,active:i<count})),outcome,diagramLabel:"Parties de la trame déjà reçues (schéma non à l'échelle)"
  });
  return [
    make("En-tête reçu","Le switch dispose de l’en-tête, mais la trame complète n’est pas encore arrivée.","En-tête wsel, trame mazal ma kamlatch.",1,false,"Réception en cours"),
    make("Données en cours de réception",mode==="cut"?"En cut-through, la transmission peut commencer après lecture des champs nécessaires, avant réception de la FCS.":"En store-and-forward, le switch attend la totalité de la trame.",""+(mode==="cut"?"Cut-through y9der ybda forwarding qbel FCS.":"Store-and-forward kaytsenna trame kamla."),2,mode==="cut",mode==="cut"?"Transmission déjà commencée":"Transmission en attente"),
    make("FCS reçue",valid?"La FCS est valide. "+(mode==="cut"?"La transmission a déjà commencé.":"Le switch peut maintenant transmettre la trame.") : mode==="cut"?"La FCS est invalide. Une partie de la trame peut déjà être sortie ; le matériel peut signaler ou marquer l’erreur, sans pouvoir retirer les bits émis.":"La FCS est invalide : le switch rejette la trame avant transmission.",
      valid?"FCS valid, trame t9der tkmmel.":mode==="cut"?"FCS invalid, chi bits y9dro ykouno deja kharjin.":"FCS invalid, switch kaydropi trame qbel forwarding.",3,valid||mode==="cut",valid?"Trame valide":mode==="cut"?"Erreur détectée après début d'émission":"Trame rejetée",!valid&&mode==="store")
  ];
}
