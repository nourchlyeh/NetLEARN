import { createHash, timingSafeEqual } from "node:crypto";
import { MAX_BODY_BYTES, MAX_RESPONSE_CHARS, tutorRequest, type TutorEvent, type TutorRequest } from "./contract";
import { formatSubnetCalculations } from "../knowledge/subnet";
import { retrieveKnowledge, knowledgeSourceIds, formatKnowledgeContext } from "../knowledge/retrieval";
import { chooseStrategy, teachingInstructions } from "../pedagogy/strategy";

export type TutorConfig = { apiKey: string; model: string; accessCode: string };
export function getTutorConfig(env: Record<string, string | undefined>): TutorConfig | null {
  const apiKey = env.OPENAI_API_KEY?.trim(), model = env.OPENAI_MODEL?.trim(), accessCode = env.NETLEARN_TUTOR_ACCESS_CODE?.trim();
  if (env.NETLEARN_ENABLE_LIVE_AI !== "true" || !apiKey || !model || !accessCode || !/^[A-Za-z0-9_-]{24,128}$/.test(accessCode)) return null;
  return { apiKey, model, accessCode };
}
export type Provider = (config: TutorConfig, conversation: TutorRequest, instructions: string, signal: AbortSignal) => AsyncIterable<string>;
const headers = { "Cache-Control": "no-store" };
const error = (status: number, message: string) => Response.json({ message }, { status, headers });
const digest = (value: string) => createHash("sha256").update(value).digest();
async function boundedJson(request: Request): Promise<unknown> {
  if (!request.body || Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) throw new Error("body");
  const reader = request.body.getReader(), decoder = new TextDecoder();
  let size = 0, text = "";
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > MAX_BODY_BYTES) throw new Error("body");
      text += decoder.decode(chunk.value, { stream: true });
    }
    return JSON.parse(text + decoder.decode());
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}

export function createTutorHandler(provider: Provider, config: () => TutorConfig | null, clock = Date.now) {
  let requests: number[] = [], active = 0;
  return async function POST(request: Request): Promise<Response> {
    const cfg = config();
    if (!cfg) return error(503, "Le mode IA n’est pas configuré. Tu peux utiliser l’aperçu local.");
    const code = request.headers.get("x-netlearn-access") ?? "";
    if (code.length > 128 || !timingSafeEqual(digest(code), digest(cfg.accessCode))) return error(401, "Code d’accès incorrect.");
    if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") return error(415, "Format de requête invalide.");
    let input: unknown;
    try { input = await boundedJson(request); } catch { return error(400, "Requête invalide ou trop volumineuse."); }
    const validated = tutorRequest.safeParse(input);
    if (!validated.success) return error(400, "Conversation invalide ou trop longue.");
    const now = clock();
    requests = requests.filter(time => time > now - 60000);
    if (requests.length >= 10 || active >= 2) return error(429, "Trop de demandes. Attends un instant et réessaie.");
    requests.push(now); active++;
    const conversation = validated.data;
    const selected = retrieveKnowledge(conversation.messages);
    const referenceIds = knowledgeSourceIds(selected);
    const instructions = teachingInstructions(conversation.language, chooseStrategy(conversation.messages.at(-1)!.text)) + "\n\n" + formatKnowledgeContext(selected) + formatSubnetCalculations(conversation.messages.at(-1)!.text);
    const abort = new AbortController();
    const cancel = () => abort.abort();
    request.signal.addEventListener("abort", cancel, { once: true });
    if (request.signal.aborted) cancel();
    const timeout = setTimeout(cancel, 60000);
    const encoder = new TextEncoder();
    let released = false;
    const release = () => { if (!released) { released = true; active--; clearTimeout(timeout); request.signal.removeEventListener("abort", cancel); } };
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const emit = (event: TutorEvent) => controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
        let length = 0, hasContent = false;
        try {
          if (referenceIds.length) emit({ type: "references", ids: referenceIds });
          for await (const text of provider(cfg, conversation, instructions, abort.signal)) {
            if (abort.signal.aborted) throw new Error("cancel");
            if (!text) continue;
            length += text.length;
            if (length > MAX_RESPONSE_CHARS) throw new Error("limit");
            hasContent ||= Boolean(text.trim());
            emit({ type: "delta", text });
          }
          if (abort.signal.aborted || !hasContent) throw new Error("incomplete");
          emit({ type: "done" });
        } catch {
          // Never forward provider payloads, keys, prompts or raw errors.
          try { emit({ type: "error", message: "Le tuteur IA n’a pas terminé sa réponse. Réessaie ou utilise l’aperçu local." }); } catch { /* client disconnected */ }
        } finally {
          release();
          try { controller.close(); } catch { /* client disconnected */ }
        }
      },
      cancel() { cancel(); }
    });
    return new Response(stream, { headers: { ...headers, "Content-Type": "application/x-ndjson; charset=utf-8", "X-Accel-Buffering": "no", "X-Content-Type-Options": "nosniff" } });
  };
}
