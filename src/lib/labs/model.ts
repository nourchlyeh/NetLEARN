export type LabId = "hub-switch" | "topologies" | "osi" | "mac-learning" | "tcp-handshake" | "vlan" | "forwarding";
export type Label = { fr: string; darija: string };
export type DeviceKind = "pc" | "switch" | "hub" | "server" | "bus";
export type Node = { id: string; label: string; kind: DeviceKind; x: number; y: number; detail?: string; failed?: boolean };
export type Edge = { from: string; to: string; state: "idle" | "flow" | "blocked" | "failed"; label?: string };
export type MacEntry = { mac: string; port: string; vlan: number };
export type StackRow = { number: number; title: string; role: string; active: boolean };
export type PacketPart = { label: string; kind: "data" | "transport" | "network" | "link" | "fcs" | "signal"; active?: boolean };
export type Step = {
  title: string; explanation: Label; nodes?: Node[]; edges?: Edge[];
  outcome?: string; table?: readonly MacEntry[]; stack?: StackRow[]; packet?: PacketPart[];
  diagramLabel?: string;
};
export const labCatalog = [
  { id: "hub-switch", title: "Hub ou switch ?", description: "Compare les ports qui reçoivent un signal ou une trame.", concept: "switch-hub", sourceIds: ["switch","mac"] },
  { id: "topologies", title: "Topologies et pannes", description: "Compare les chemins et simule une panne.", concept: "topologies", sourceIds: ["topology","stp"] },
  { id: "osi", title: "OSI et encapsulation", description: "Suis les données à travers les sept couches.", concept: "encapsulation", sourceIds: ["osi","rfc1122","rfc9293"] },
  { id: "mac-learning", title: "Apprentissage MAC", description: "Observe l'évolution de la table MAC et le flooding.", concept: "mac-learning", sourceIds: ["mac"] },
  { id: "tcp-handshake", title: "TCP : three-way handshake", description: "Synchronise deux équipements, SYN → SYN-ACK → ACK.", concept: "tcp", sourceIds: ["rfc9293"] },
  { id: "vlan", title: "Segmentation VLAN", description: "Change le VLAN du destinataire et observe l'isolation.", concept: "vlan", sourceIds: ["vlan","mac"] },
  { id: "forwarding", title: "Cut-through / Store-and-forward", description: "Compare le moment où commence la transmission et le contrôle FCS.", concept: "forwarding-modes", sourceIds: ["forwarding"] }
] as const;
export const labForConcept = (id: string): LabId | undefined => (
  id === "osi" || id === "tcp-ip-model" ? "osi" : id === "redundancy-stp" ? "topologies" :
  id === "ethernet-mac" ? "mac-learning" : labCatalog.find(lab => lab.concept === id)?.id
);
export function isLabId(value: string): value is LabId { return labCatalog.some(lab => lab.id === value); }
