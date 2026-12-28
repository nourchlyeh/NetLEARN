import { MAX_RESPONSE_CHARS, streamEvent } from "./contract";
import type { SourceId } from "../knowledge/sources";

export async function readTutorStream(response: Response, onDelta: (text: string) => void, onReferences?: (ids: SourceId[]) => void) {
  if (!response.ok) {
    const data: unknown = await response.json().catch(() => ({}));
    const message = typeof data === "object" && data !== null && "message" in data && typeof data.message === "string" ? data.message : "Le tuteur est indisponible. Réessaie.";
    throw new Error(message);
  }
  if (!response.body || !response.headers.get("content-type")?.includes("application/x-ndjson")) throw new Error("Réponse invalide du tuteur.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "", total = "", done = false, referencesReceived = false;
  function line(value: string) {
    if (!value.trim()) return;
    if (done) throw new Error("Flux inattendu.");
    const event = streamEvent.parse(JSON.parse(value));
    if (event.type === "references") {
      if (referencesReceived || total) throw new Error("Références inattendues.");
      referencesReceived = true; onReferences?.([...new Set(event.ids)]); return;
    }
    if (event.type === "error") throw new Error(event.message);
    if (event.type === "done") { done = true; return; }
    total += event.text;
    if (total.length > MAX_RESPONSE_CHARS) throw new Error("Réponse trop longue.");
    onDelta(total);
  }
  try {
    while (true) {
      const item = await reader.read();
      if (item.done) break;
      buffer += decoder.decode(item.value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";
      for (const value of lines) line(value);
      if (buffer.length > MAX_RESPONSE_CHARS * 6 + 1000) throw new Error("Flux invalide.");
    }
    buffer += decoder.decode();
    if (buffer.trim()) line(buffer);
    if (!done || !total.trim()) throw new Error("La réponse a été interrompue. Réessaie.");
    return total;
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}
