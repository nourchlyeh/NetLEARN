import { describe, expect, it } from "vitest";
import { concepts, modules, conceptById } from "../../src/lib/knowledge/curriculum";
import { sources, isSourceId } from "../../src/lib/knowledge/sources";
import { browseConcepts, searchConcepts, retrieveKnowledge, prerequisitePath, knowledgeSourceIds, formatKnowledgeContext, MAX_CONCEPTS } from "../../src/lib/knowledge/retrieval";
import { calculateIPv4Subnet, findIPv4Subnets, formatSubnetCalculations } from "../../src/lib/knowledge/subnet";

describe("catalog integrity", () => {
  it("has 16 modules and 25 unique concepts covering every module", () => {
    expect(modules).toHaveLength(16);
    expect(concepts).toHaveLength(25);
    expect(conceptById.size).toBe(concepts.length);
    expect(new Set(concepts.map(c => c.module))).toEqual(new Set(modules.map(m => m.id)));
  });
  it.each(concepts)("$id has complete, source-backed educational content", c => {
    expect(c.id).toMatch(/^[a-z0-9-]+$/);
    expect(c.title.trim().length).toBeGreaterThan(0);
    for (const text of [c.definition, c.explanation.fr, c.explanation.darija, c.example, c.misconception.claim, c.misconception.correction]) expect(text.trim().length).toBeGreaterThan(10);
    expect(c.explanation.fr).not.toBe(c.explanation.darija);
    expect(c.facts.length).toBeGreaterThanOrEqual(2);
    expect(c.aliases.length).toBeGreaterThan(0);
    expect(c.sources.length).toBeGreaterThan(0);
    expect(new Set(c.sources).size).toBe(c.sources.length);
    expect(c.sources.every(isSourceId)).toBe(true);
    for (const ref of c.sources) expect(new URL(sources[ref].url).protocol).toBe("https:");
  });
  it("has an acyclic prerequisite graph with no dangling IDs, in dependency order", () => {
    const seen = new Set<string>(), visiting = new Set<string>();
    function visit(id: string) {
      expect(visiting.has(id), "Cycle: " + id).toBe(false);
      if (seen.has(id)) return;
      const node = conceptById.get(id);
      expect(node, "Missing: " + id).toBeDefined();
      visiting.add(id);
      for (const p of node!.prerequisites) visit(p);
      visiting.delete(id); seen.add(id);
    }
    concepts.forEach(c => visit(c.id));
    expect(seen.size).toBe(concepts.length);
    for (const c of concepts) {
      const path = prerequisitePath(c.id);
      expect(path.some(p => p.id === c.id)).toBe(false);
      expect(new Set(path.map(p => p.id)).size).toBe(path.length);
      path.forEach((p, index) => p.prerequisites.forEach(dep => expect(path.slice(0,index).map(c => c.id)).toContain(dep)));
      c.prerequisites.forEach(dep => expect(path.map(p => p.id)).toContain(dep));
    }
  });
});

describe("multilingual, context-aware curriculum retrieval", () => {
  it.each([
    ["chrhli l'encapsulation", "encapsulation"],
    ["LE RÔLE DES COUCHES OSI", "osi"],
    ["Chrhli cut through w hadik dl forward", "forwarding-modes"],
    ["store-and-forward", "forwarding-modes"],
    ["3lach switch kaydir flooding", "mac-learning"],
    ["adresse MAC sur 6 octets", "ethernet-mac"],
    ["table MAC", "mac-learning"],
    ["topologie en étoile hiérarchique", "topologies"],
    ["réseau métropolitain", "network-scope"],
    ["fibre optique", "media"],
    ["routeur couche 3", "router-ap"],
    ["modèle TCP/IP", "tcp-ip-model"],
    ["UDP plus rapide ?", "udp"],
    ["Nsit DHCP", "dhcp"],
    ["DNS et adresse IP", "dns"],
    ["ARP request", "arp"],
    ["VLAN 10", "vlan"],
    ["STP redondance", "redundancy-stp"],
    ["table de routage", "routing"],
    ["IPv6", "ipv6"],
    ["Calculer 192.0.2.65/26", "subnetting"],
    ["pare-feu", "security"],
    ["ping échoue", "troubleshooting"]
  ])("retrieves %s as %s", (query, id) => {
    expect(searchConcepts(query).map(c => c.id)).toContain(id);
  });
  it("ranks precise multiword matches before generic words and retrieves comparisons", () => {
    expect(searchConcepts("table MAC")[0]?.id).toBe("mac-learning");
    expect(searchConcepts("modèle TCP/IP")[0]?.id).toBe("tcp-ip-model");
    expect(searchConcepts("différence entre TCP et UDP").map(c => c.id)).toEqual(expect.arrayContaining(["tcp","udp"]));
  });
  it("distinguishes browse partial matches from tutor grounding", () => {
    expect(browseConcepts("encap").map(c => c.id)).toContain("encapsulation");
    expect(searchConcepts("encap")).toEqual([]);
    expect(searchConcepts("manipulation de texte")).toEqual([]);
  });
  it("carries recognized topics over narrow follow-ups only, preferring student context", () => {
    const first = [{role:"student" as const,text:"Explique cut through"}, {role:"tutor" as const,text:"TCP, UDP, DNS, VLAN"}];
    const follow = (text: string) => retrieveKnowledge([...first,{role:"student",text}]).map(c => c.id);
    expect(follow("Mfhmtch mzyan")).toEqual(["forwarding-modes"]);
    expect(follow("Donne moi une définition en français")).toEqual(["forwarding-modes"]);
    expect(follow("Chrhli BGP")).toEqual([]);
    expect(follow("Donne un exemple de BGP")).toEqual([]);
    expect(follow("Nsit DHCP")).toEqual(["dhcp"]);
    expect(retrieveKnowledge([...first,{role:"student",text:"BGP"},{role:"tutor",text:"Question"},{role:"student",text:"Mfhmtch"}])).toEqual([]);
  });
  it("caps concepts and source IDs, does not invent grounding", () => {
    const selected = retrieveKnowledge([{role:"student",text:"TCP UDP OSI VLAN ARP DNS DHCP switch fibre IP"}]);
    expect(selected).toHaveLength(MAX_CONCEPTS);
    const ids = knowledgeSourceIds(selected);
    expect(ids.every(isSourceId)).toBe(true);
    expect(ids.length).toBeLessThanOrEqual(16);
    expect(new Set(ids).size).toBe(ids.length);
    expect(formatKnowledgeContext([])).toContain("No matching local curriculum");
    expect(formatKnowledgeContext(searchConcepts("table MAC"))).toContain("MAC source");
    expect(formatKnowledgeContext(searchConcepts("cut-through"))).toContain("FCS");
  });
});

describe("IPv4 deterministic subnet calculations", () => {
  it("normalizes a host to its /26 network and calculates boundaries", () => {
    expect(calculateIPv4Subnet("192.0.2.100/26")).toEqual({
      input:"192.0.2.100/26",prefix:26,mask:"255.255.255.192",first:"192.0.2.64",last:"192.0.2.127",
      size:64,kind:"ordinary",usableCount:62,firstHost:"192.0.2.65",lastHost:"192.0.2.126",broadcast:"192.0.2.127"
    });
  });
  it("handles boundaries without signed integer overflow", () => {
    expect(calculateIPv4Subnet("255.255.255.255/0")).toMatchObject({first:"0.0.0.0",last:"255.255.255.255",size:4294967296,mask:"0.0.0.0"});
    expect(calculateIPv4Subnet("192.0.2.1/31")).toMatchObject({first:"192.0.2.0",last:"192.0.2.1",broadcast:null,usableCount:2,kind:"point-to-point-only"});
    expect(calculateIPv4Subnet("192.0.2.1/32")).toMatchObject({first:"192.0.2.1",last:"192.0.2.1",broadcast:null,usableCount:1,mask:"255.255.255.255",kind:"host-route"});
    expect(formatSubnetCalculations("192.0.2.1/31")).toContain("point-to-point link");
  });
  it.each(["192.256.2.1/24","192.0.2.1/33","192.0.2/24","192.00.2.1/24","2001:db8::1/64","9/10","192.0.2.1/-1"])("rejects invalid or unrelated input %s", value => expect(calculateIPv4Subnet(value)).toBeNull());
  it("finds only valid IPv4 CIDRs, not grade scores, and limits context", () => {
    const results = findIPv4Subnets("Note 9/10. 192.0.2.1/24. 192.0.2.1/24 et 198.51.100.2/30, 203.0.113.1/25.");
    expect(results.map(s => s.input)).toEqual(["192.0.2.1/24","198.51.100.2/30"]);
    expect(findIPv4Subnets("192.0.2.1/33 et 9/10")).toEqual([]);
  });
});
