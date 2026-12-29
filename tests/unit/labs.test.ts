import { describe, expect, it } from "vitest";
import { labCatalog, labForConcept, isLabId, type Step } from "../../src/lib/labs/model";
import { defaultOptions, labSteps } from "../../src/lib/labs/scenarios";
import { hosts, hubForward, switchFrame, hubSwitchSteps, macLearningSteps, vlanSteps, BROADCAST } from "../../src/lib/labs/switching";
import { topologySteps, topologyGraph, pathBetween, type Topology } from "../../src/lib/labs/topologies";
import { osiSteps, tcpHandshakeSteps, forwardingSteps } from "../../src/lib/labs/protocols";
import { conceptById } from "../../src/lib/knowledge/curriculum";
import { isSourceId } from "../../src/lib/knowledge/sources";

function assertDiagram(step:Step){
  expect(step.title).toBeTruthy();
  expect(step.explanation.fr).toBeTruthy();
  expect(step.explanation.darija).toBeTruthy();
  if(step.nodes&&step.edges){
    const ids=new Set(step.nodes.map(n=>n.id));
    expect(ids.size).toBe(step.nodes.length);
    for(const n of step.nodes){expect(n.x).toBeGreaterThan(0);expect(n.x).toBeLessThan(600);expect(n.y).toBeGreaterThan(0);expect(n.y).toBeLessThan(320);}
    for(const e of step.edges){expect(ids.has(e.from)&&ids.has(e.to)).toBe(true);expect(e.from).not.toBe(e.to);if(e.state==="flow"){expect(step.nodes.find(n=>n.id===e.from)?.failed).not.toBe(true);expect(step.nodes.find(n=>n.id===e.to)?.failed).not.toBe(true);}}
  }
}
const outgoing=(step:Step,center="center")=>step.edges?.filter(e=>e.from===center&&e.state==="flow").map(e=>e.to)??[];

describe("lab catalog",()=>{
  it("has seven distinct labs, each linked to existing knowledge and technical references",()=>{
    expect(labCatalog).toHaveLength(7);expect(new Set(labCatalog.map(l=>l.id)).size).toBe(7);
    labCatalog.forEach(l=>{expect(isLabId(l.id)).toBe(true);expect(conceptById.has(l.concept)).toBe(true);expect(l.sourceIds.every(isSourceId)).toBe(true);expect(labForConcept(l.concept)).toBe(l.id);});
    expect(labForConcept("ethernet-mac")).toBe("mac-learning");expect(isLabId("untrusted")).toBe(false);
  });
  it.each(labCatalog)("$id renders valid default steps",lab=>{const steps=labSteps(lab.id,defaultOptions);expect(steps.length).toBeGreaterThan(1);steps.forEach(assertDiagram);});
});

describe("layer 1 and layer 2 forwarding",()=>{
  const frame={ingress:"A",source:hosts[0].mac,destination:hosts[2].mac};
  it("hub repeats only to enabled ports other than ingress",()=>{
    expect(hubForward(hosts,"A")).toEqual(["B","C","D"]);
    expect(hubForward(hosts.map(p=>({...p,enabled:p.id!=="B"})),"A")).toEqual(["C","D"]);
    expect(hubForward(hosts,"missing")).toEqual([]);
  });
  it("learns source, not destination, and floods unknown unicast",()=>{
    const result=switchFrame(hosts,[],frame);
    expect(result.decision).toBe("flood");expect(result.ports).toEqual(["B","C","D"]);
    expect(result.table).toEqual([{mac:hosts[0].mac,port:"A",vlan:10}]);
  });
  it("learns the reply and sends a subsequent known unicast only to C",()=>{
    const first=switchFrame(hosts,[],frame);
    const reply=switchFrame(hosts,first.table,{ingress:"C",source:hosts[2].mac,destination:hosts[0].mac});
    expect(reply.decision).toBe("known");expect(reply.ports).toEqual(["A"]);
    const again=switchFrame(hosts,reply.table,frame);
    expect(again.ports).toEqual(["C"]);expect(again.table).toHaveLength(2);
  });
  it("filters a known destination on the ingress port",()=>{
    const result=switchFrame(hosts,[{mac:hosts[2].mac,port:"A",vlan:10}],frame);
    expect(result.decision).toBe("filtered");expect(result.ports).toEqual([]);
  });
  it("updates a moved source within its VLAN without affecting another VLAN",()=>{
    const prior=[{mac:hosts[0].mac,port:"B",vlan:10},{mac:hosts[0].mac,port:"D",vlan:20}];
    const result=switchFrame(hosts,prior,frame);
    expect(result.table).toEqual([{mac:hosts[0].mac,port:"D",vlan:20},{mac:hosts[0].mac,port:"A",vlan:10}]);
  });
  it("never crosses the ingress VLAN or uses disabled ports",()=>{
    const ports=hosts.map(p=>({...p,vlan:p.id==="C"?20:10,enabled:p.id!=="D"}));
    const result=switchFrame(ports,[{mac:hosts[2].mac,port:"C",vlan:20}],frame);
    expect(result.ports).toEqual(["B"]);expect(result.decision).toBe("flood");
    const broadcast=switchFrame(ports,[],{...frame,destination:BROADCAST});
    expect(broadcast.decision).toBe("broadcast");expect(broadcast.ports).toEqual(["B"]);
  });
  it("rejects invalid ingress or group source, and explicitly does not simulate general multicast",()=>{
    expect(switchFrame(hosts,[],{...frame,ingress:"X"}).decision).toBe("invalid");
    expect(switchFrame(hosts,[],{...frame,source:BROADCAST}).decision).toBe("invalid");
    expect(switchFrame(hosts,[],{...frame,destination:"01:00:5e:00:00:01"}).decision).toBe("invalid");
  });
  it.each(["B","C","D"] as const)("compares hub and switch for %s",target=>{
    expect(outgoing(hubSwitchSteps("hub",target,true).at(-1)!)).toEqual(["B","C","D"]);
    expect(outgoing(hubSwitchSteps("switch",target,true).at(-1)!)).toEqual([target]);
    expect(outgoing(hubSwitchSteps("switch",target,false).at(-1)!)).toEqual(["B","C","D"]);
  });
  it("models MAC-table growth and VLAN isolation in its rendered steps",()=>{
    expect(macLearningSteps().map(s=>s.table?.length)).toEqual([0,1,2,2]);
    expect(outgoing(macLearningSteps()[1])).toEqual(["B","C","D"]);
    expect(outgoing(vlanSteps(false).at(-1)!)).toEqual(["C"]);
    expect(outgoing(vlanSteps(true).at(-1)!)).toEqual(["B","C"]);
    expect(vlanSteps(false).at(-1)?.outcome).toBe("B ne reçoit pas la trame");
  });
});
describe("topology reachability, not routing protocol simulation",()=>{
  it.each(["star","hierarchical","mesh","ring","bus"] as Topology[])("%s has a path without failure",kind=>{
    const graph=topologyGraph(kind);expect(pathBetween(graph.nodes,graph.links,"A","C").length).toBeGreaterThan(1);
    topologySteps(kind,false).forEach(assertDiagram);topologySteps(kind,true).forEach(assertDiagram);
  });
  it.each(["star","hierarchical","bus"] as Topology[])("central failure disconnects A and C in %s",kind=>expect(topologySteps(kind,true).at(-1)?.outcome).toBe("Aucun chemin physique"));
  it.each(["mesh","ring"] as Topology[])("one failed link leaves a potential alternate physical path in %s",kind=>expect(topologySteps(kind,true).at(-1)?.outcome).toMatch(/Chemin physique/));
});
describe("protocol state transitions",()=>{
  it("shows seven conceptual layers in both directions and adds Ethernet FCS only at layer 2",()=>{
    const send=osiSteps("send"),recv=osiSteps("receive");
    expect(send.map(s=>s.stack?.find(r=>r.active)?.number)).toEqual([7,6,5,4,3,2,1]);
    expect(recv.map(s=>s.stack?.find(r=>r.active)?.number)).toEqual([1,2,3,4,5,6,7]);
    expect(send[0].packet?.map(p=>p.label)).toEqual(["Données"]);
    expect(send[3].packet?.map(p=>p.label)).toEqual(["TCP","Données"]);
    expect(send[4].packet?.map(p=>p.label)).toEqual(["IP","TCP","Données"]);
    expect(send[5].packet?.map(p=>p.label)).toEqual(["Ethernet","IP","TCP","Données","FCS"]);
    expect(send[6].packet?.[0].kind).toBe("signal");
    expect(recv[6].packet?.map(p=>p.label)).toEqual(["Données"]);
  });
  it("computes SYN and ACK values and only reports both established after the final ACK",()=>{
    const s=tcpHandshakeSteps(100,500);
    expect(s.map(x=>x.diagramLabel)).toEqual([undefined,"SYN · SEQ=100","SYN + ACK · SEQ=500 · ACK=101","ACK · SEQ=101 · ACK=501"]);
    expect(s[2].nodes?.map(n=>n.detail)).toEqual(["ESTABLISHED","SYN-RECEIVED"]);
    expect(s[3].nodes?.map(n=>n.detail)).toEqual(["ESTABLISHED","ESTABLISHED"]);
    expect(s[2].edges?.[0]).toMatchObject({from:"server",to:"client",state:"flow"});
  });
  it("wraps TCP 32-bit sequence arithmetic",()=>expect(tcpHandshakeSteps(4294967295,4294967295)[3].diagramLabel).toBe("ACK · SEQ=0 · ACK=0"));
  it("compares early forwarding versus FCS validation and corrupted frame handling",()=>{
    const cut=forwardingSteps("cut",false),store=forwardingSteps("store",false),valid=forwardingSteps("store",true);
    expect(outgoing(cut[1],"s")).toEqual(["b"]);expect(outgoing(store[1],"s")).toEqual([]);
    expect(store[2].edges?.[1].state).toBe("blocked");expect(store[2].outcome).toBe("Trame rejetée");
    expect(cut[2].outcome).toBe("Erreur détectée après début d'émission");expect(outgoing(valid[2],"s")).toEqual(["b"]);
    [...cut,...store,...valid].forEach(assertDiagram);
  });
});
