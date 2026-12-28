import { z } from "zod";
import { isSourceId, type SourceId } from "../knowledge/sources";
import type { Message } from "../../types/tutor";

export const MAX_TURNS = 10;
export const MAX_HISTORY_CHARS = 24000;
export const MAX_RESPONSE_CHARS = 12000;
export const MAX_BODY_BYTES = 110000;
const chatMessage = z.discriminatedUnion("role", [
  z.object({ role: z.literal("student"), text: z.string().trim().min(1).max(1000) }).strict(),
  z.object({ role: z.literal("tutor"), text: z.string().trim().min(1).max(MAX_RESPONSE_CHARS) }).strict()
]);
export const tutorRequest = z.object({
  language: z.enum(["fr", "darija"]),
  messages: z.array(chatMessage).min(1).max(MAX_TURNS * 2 - 1)
}).strict().superRefine(({ messages }, ctx) => {
  if (messages.length % 2 !== 1 || messages.some((m, i) => m.role !== (i % 2 === 0 ? "student" : "tutor")))
    ctx.addIssue({ code: "custom", message: "Conversation roles must alternate and end with a student turn." });
  if (messages.reduce((n, m) => n + m.text.length, 0) > MAX_HISTORY_CHARS)
    ctx.addIssue({ code: "custom", message: "Conversation too long." });
});
export type TutorRequest = z.infer<typeof tutorRequest>;
export const streamEvent = z.discriminatedUnion("type", [
  z.object({ type: z.literal("references"), ids: z.array(z.custom<SourceId>(value => typeof value === "string" && isSourceId(value))).min(1).max(16) }).strict(),
  z.object({ type: z.literal("delta"), text: z.string().min(1).max(MAX_RESPONSE_CHARS) }).strict(),
  z.object({ type: z.literal("done") }).strict(),
  z.object({ type: z.literal("error"), message: z.string().min(1).max(500) }).strict()
]);
export type TutorEvent = z.infer<typeof streamEvent>;

// Retain only completed pairs, starting with the most recent. No persistent memory.
export function selectHistory(history: Message[], latest: string): TutorRequest["messages"] {
  const result: TutorRequest["messages"] = [{ role: "student", text: latest }];
  let length = latest.length;
  for (let i = history.length - 2; i >= 0 && result.length < MAX_TURNS * 2 - 1; i -= 2) {
    const student = history[i], tutor = history[i + 1];
    if (student.role !== "student" || tutor.role !== "tutor" || !student.text.trim() || !tutor.text.trim()) break;
    const pairLength = student.text.length + tutor.text.length;
    if (length + pairLength > MAX_HISTORY_CHARS || tutor.text.length > MAX_RESPONSE_CHARS || student.text.length > 1000) break;
    result.unshift({ role: "student", text: student.text }, { role: "tutor", text: tutor.text });
    length += pairLength;
  }
  return result;
}
