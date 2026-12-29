import { TutorWorkspace } from "@/components/tutor/TutorWorkspace";
import { conceptById } from "@/lib/knowledge/curriculum";
export default async function Home({ searchParams }: { searchParams: Promise<{ concept?: string | string[]; resume?: string | string[] }> }) {
  const { concept, resume } = await searchParams;
  const selected = typeof concept === "string" ? conceptById.get(concept) : undefined;
  return <TutorWorkspace key={selected?.id ?? (typeof resume==="string"?resume:"default")} resumeId={typeof resume==="string"&&/^[0-9a-f-]{36}$/i.test(resume)?resume:undefined} initialPrompt={selected ? "Explique-moi : " + selected.title : undefined} />;
}
