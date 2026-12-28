import { TutorWorkspace } from "@/components/tutor/TutorWorkspace";
import { conceptById } from "@/lib/knowledge/curriculum";
export default async function Home({ searchParams }: { searchParams: Promise<{ concept?: string | string[] }> }) {
  const { concept } = await searchParams;
  const selected = typeof concept === "string" ? conceptById.get(concept) : undefined;
  return <TutorWorkspace key={selected?.id ?? "default"} initialPrompt={selected ? "Explique-moi : " + selected.title : undefined} />;
}
