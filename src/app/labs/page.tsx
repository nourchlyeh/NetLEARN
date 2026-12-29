import type { Metadata } from "next";
import { LabWorkspace } from "@/components/labs/LabWorkspace";
import { isLabId } from "@/lib/labs/model";
export const metadata:Metadata={title:"Laboratoire réseau — NetLEARN"};
export default async function LabsPage({searchParams}:{searchParams:Promise<{lab?:string|string[]}>}) {
  const {lab}=await searchParams;
  return <LabWorkspace key={typeof lab==="string"&&isLabId(lab)?lab:"hub-switch"} initialLab={typeof lab==="string"&&isLabId(lab)?lab:"hub-switch"}/>;
}
