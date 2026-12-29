import { concepts, conceptById, type Concept } from "./curriculum";
import { sources, type SourceId } from "./sources";
import { findIPv4Subnets } from "./subnet";

export const MAX_CONCEPTS = 4;
export const MAX_REFERENCE_IDS = 16;
export const normalize = (value: string) => value.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const index = concepts.map(concept => ({ concept, aliases: [...new Set([concept.title, ...concept.aliases].map(normalize))].filter(Boolean) }));

export function searchConcepts(query: string): Concept[] {
  const text = normalize(query);
  if (!text) return [];
  const padded = " " + text + " ";
  const hasSubnet = findIPv4Subnets(query).length > 0;
  const candidates = index.map(({ concept, aliases }) => {
    const hits = aliases.filter(alias => padded.includes(" " + alias + " "));
    // Prefer a precise phrase to generic single tokens, and avoid inflating scores with overlapping aliases.
    let score = Math.max(0, ...hits.map(alias => alias === text ? 1000 : alias.split(" ").length * 10 + Math.min(alias.length, 20)));
    if (concept.id === "subnetting" && hasSubnet) score = Math.max(75, score);
    return { concept, score };
  });
  return candidates.filter(item => item.score > 0).sort((a, b) => b.score - a.score || a.concept.id.localeCompare(b.concept.id)).map(item => item.concept);
}

// Separate, permissive search for the library; never use partial words as tutor grounding.
export function browseConcepts(query: string): Concept[] {
  const text = normalize(query);
  if (!text) return [...concepts];
  const exact = searchConcepts(query);
  const extra = index.filter(({ concept, aliases }) => !exact.includes(concept)
    && aliases.some(alias => alias.includes(text))).map(({ concept }) => concept);
  return [...exact, ...extra];
}

type Turn = { role: "student" | "tutor"; text: string };
// Deliberately narrow: don't carry a stale concept into a new unknown topic.
const followup = (value: string) => {
  const t = normalize(value);
  return /^(?:m[ae]?f[ah]?h?e?m?t?ch(?: mzyan)?|ma[fh]+e?mtch(?: mzyan)?|ما فهمتش|مافهمتش|nsit|نسيت|je n ai pas compris|pas compris|plus simple|simplifie(?: moi)?|3awd(?: chrhli)?|pourquoi|3lach|kifach|et pourquoi|(?:donne(?: moi)? )?(?:un exemple|une definition|definition)(?: en francais| pour l examen| d examen| en francais pour l examen)?|autre exemple|testini|test moi|explique encore|chrhli hadchi)$/.test(t);
};
export function retrieveKnowledge(turns: readonly Turn[]): Concept[] {
  const studentTurns = turns.filter(turn => turn.role === "student");
  for (let i = studentTurns.length - 1; i >= 0; i--) {
    const text = studentTurns[i].text;
    const direct = searchConcepts(text);
    if (direct.length) return direct.slice(0, MAX_CONCEPTS);
    if (!followup(text)) return [];
  }
  return [];
}
export function prerequisitePath(id: string): Concept[] {
  const visited = new Set<string>(), result: Concept[] = [];
  function visit(current: string) {
    if (visited.has(current)) return;
    const concept = conceptById.get(current);
    if (!concept) return;
    visited.add(current);
    concept.prerequisites.forEach(visit);
    if (current !== id) result.push(concept);
  }
  visit(id);
  return result;
}
export function knowledgeSourceIds(selected: readonly Concept[]): SourceId[] {
  return [...new Set(selected.slice(0, MAX_CONCEPTS).flatMap(concept => concept.sources))].slice(0, MAX_REFERENCE_IDS);
}
export function formatKnowledgeContext(selected: readonly Concept[]): string {
  if (!selected.length) return "No matching local curriculum concept. Use general knowledge cautiously; do not claim a local reference or uploaded-course grounding.";
  const facts = selected.slice(0, MAX_CONCEPTS).map(c => [
    "Concept: " + c.title + " (" + c.id + ")",
    "French definition: " + c.definition,
    "Technical facts: " + c.facts.join(" | "),
    "Common misconception: " + c.misconception.claim + " Correction: " + c.misconception.correction,
    "Example: " + c.example,
    "Prerequisites: " + c.prerequisites.map(id => conceptById.get(id)?.title).filter(Boolean).join(", "),
    "References: " + c.sources.map(id => sources[id].title).join("; ")
  ].join("\n")).join("\n\n");
  return "SERVER-SELECTED CURRICULUM REFERENCE NOTES (authored summaries, not live browsing):\n" + facts +
    "\nUse these notes only when relevant. Preserve their qualifications, distinguish general supplemental knowledge, and never invent a source. The application displays the retrieved references separately; these are not proof of every generated claim.";
}
