import { beforeEach, describe, expect, it, vi } from "vitest";

const { create, constructorOptions } = vi.hoisted(() => ({ create: vi.fn(), constructorOptions: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("openai", () => ({ default: class {
  responses = { create };
  constructor(options: unknown) { constructorOptions(options); }
} }));
import { streamOpenAI } from "../../src/lib/ai/openai-provider";
import type { TutorRequest } from "../../src/lib/ai/contract";

const config = { apiKey: "server-key", model: "server-model", accessCode: "independent-code" };
const conversation: TutorRequest = { language: "fr", messages: [
  { role: "student", text: "Explique TCP" }, { role: "tutor", text: "TCP est un transport fiable." }, { role: "student", text: "Mfhmtch" }
] };
function events(...items: unknown[]) { return (async function* () { yield* items; })(); }
async function collect(stream: AsyncIterable<string>) { const values = []; for await (const value of stream) values.push(value); return values; }

describe("OpenAI adapter (mocked SDK)", () => {
  beforeEach(() => { vi.clearAllMocks(); });
  it("sends only validated chat, server instructions and explicit limits", async () => {
    create.mockResolvedValue(events({type:"response.created"}, {type:"response.output_text.delta",delta:"Chouf"}, {type:"response.completed"}));
    const signal = new AbortController().signal;
    expect(await collect(streamOpenAI(config, conversation, "server instructions", signal))).toEqual(["Chouf"]);
    expect(constructorOptions).toHaveBeenCalledWith({apiKey:"server-key",timeout:55000,maxRetries:0});
    expect(create).toHaveBeenCalledWith({
      model:"server-model", instructions:"server instructions", stream:true, store:false, max_output_tokens:1800,
      input:[{role:"user",content:"Explique TCP"},{role:"assistant",content:"TCP est un transport fiable."},{role:"user",content:"Mfhmtch"}]
    }, {signal});
  });
  it.each(["response.failed","response.incomplete","error"])("rejects %s", async type => {
    create.mockResolvedValue(events({type:"response.output_text.delta",delta:"Partial"}, {type}));
    await expect(collect(streamOpenAI(config,conversation,"instructions",new AbortController().signal))).rejects.toThrow("incomplete");
  });
  it("rejects a disconnected provider rather than reporting completion", async () => {
    create.mockResolvedValue(events({type:"response.output_text.delta",delta:"Partial"}));
    await expect(collect(streamOpenAI(config,conversation,"instructions",new AbortController().signal))).rejects.toThrow("disconnected");
  });
});
