import type { Metadata } from "next";
import { AssessmentWorkspace } from "@/components/assessment/AssessmentWorkspace";
import { conceptById } from "@/lib/knowledge/curriculum";
export const metadata:Metadata={title:"Entraînement réseau — NetLEARN"};
export default async function AssessmentPage({searchParams}:{searchParams:Promise<{concept?:string|string[]}>}){
 const {concept}=await searchParams;
 return <AssessmentWorkspace initialConcept={typeof concept==="string"&&conceptById.has(concept)?concept:"all"}/>;
}
