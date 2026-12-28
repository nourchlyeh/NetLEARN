import { lessons } from "./lessons";
import type { TeachingLanguage, TopicId } from "../../types/tutor";
const normalize = (input: string) => input.toLowerCase().normalize("NFD").replace(/\p{Diacritic}/gu, "").trim();
const patterns: [TopicId, RegExp][] = [
  ["encapsulation", /\b(?:encapsulation|decapsulation)\b/],
  ["switch-hub", /\b(?:switch|hub)\b/],
  ["tcp-udp", /\b(?:tcp|udp)\b/],
  ["osi", /\bosi\b/]
];

export function previewReply(input: string, language: TeachingLanguage, previousTopic?: TopicId) {
  const text = normalize(input);
  const direct = patterns.filter(([, regex]) => regex.test(text));
  const simple = /m[ae]?f[ah]?h?e?m?t?ch|pas compris|simplifi|plus simple|3awd/.test(text);
  const definition = /definition/.test(text);
  const example = /exemple|mithal/.test(text);
  const topic = direct.length === 1 ? direct[0][0] : direct.length === 0 && (simple || definition || example) ? previousTopic : undefined;
  const lesson = lessons.find((item) => item.id === topic);
  if (!lesson) return { topic: previousTopic, text: language === "fr"
    ? "Cette version est une démonstration locale, pas encore un tuteur IA. Choisis un des quatre sujets proposés pour essayer une explication, ou demande un exemple après une leçon."
    : "Hadi ghir version démo, mazal ma fiha AI. Khtar wa7d mn 4 sujets li kaynin, ola tlb exemple men be3d leçon." };
  if (definition) return { topic, text: lesson.definition };
  if (simple) return { topic, text: lesson.simpler[language] + "\n\nDéfinition pour l’examen : " + lesson.definition };
  if (example) return { topic, text: lesson.example[language] };
  return { topic, text: lesson.explanation[language] + "\n\nExemple : " + lesson.example[language] + "\n\nDéfinition pour l’examen : " + lesson.definition };
}
