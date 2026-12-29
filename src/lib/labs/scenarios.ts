import { hubSwitchSteps, macLearningSteps, vlanSteps } from "./switching";
import { topologySteps, type Topology } from "./topologies";
import { osiSteps, tcpHandshakeSteps, forwardingSteps } from "./protocols";
import type { LabId, Step } from "./model";

export type Options = {
  device:"hub"|"switch"; target:"B"|"C"|"D"; warm:boolean; topology:Topology; failure:boolean;
  direction:"send"|"receive"; sameVlan:boolean; clientISN:number; mode:"cut"|"store"; valid:boolean;
};
export const defaultOptions:Options={device:"switch",target:"C",warm:true,topology:"star",failure:false,direction:"send",sameVlan:false,clientISN:100,mode:"cut",valid:true};
export function labSteps(lab:LabId, options:Options):Step[] {
  switch(lab){
    case "hub-switch": return hubSwitchSteps(options.device,options.target,options.warm);
    case "topologies": return topologySteps(options.topology,options.failure);
    case "osi": return osiSteps(options.direction);
    case "mac-learning": return macLearningSteps();
    case "tcp-handshake": return tcpHandshakeSteps(options.clientISN,500);
    case "vlan": return vlanSteps(options.sameVlan);
    case "forwarding": return forwardingSteps(options.mode,options.valid);
  }
}
