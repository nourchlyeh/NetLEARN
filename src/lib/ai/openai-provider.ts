import "server-only";
import OpenAI from "openai";
import type { Provider } from "./tutor-server";

export const streamOpenAI: Provider = async function* (config, conversation, instructions, signal) {
  const client = new OpenAI({ apiKey: config.apiKey, timeout: 55000, maxRetries: 0 });
  const stream = await client.responses.create({
    model: config.model,
    instructions,
    input: conversation.messages.map(message => ({ role: message.role === "student" ? "user" as const : "assistant" as const, content: message.text })),
    stream: true,
    store: false,
    max_output_tokens: 1800
  }, { signal });
  let complete = false;
  for await (const event of stream) {
    if (event.type === "response.output_text.delta" || event.type === "response.refusal.delta") yield event.delta;
    else if (event.type === "response.completed") complete = true;
    else if (event.type === "response.failed" || event.type === "response.incomplete" || event.type === "error") throw new Error("Provider response incomplete");
  }
  if (!complete) throw new Error("Provider stream disconnected");
};
