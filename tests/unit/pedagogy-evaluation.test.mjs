import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { createTutorHandler } from "../../src/lib/ai/tutor-server.ts";
import { validateSuite, countTurns, readTutorResponse, runEvaluation, summarize } from "../../scripts/evaluate-pedagogy.mjs";

const suite = JSON.parse(readFileSync(new URL("../fixtures/tutor-pedagogy-realistic.json", import.meta.url), "utf8"));
const access = "test-only-abcdefghijklmnopqrstuvwxyz";
const endpoint = "http://127.0.0.1:3000/api/tutor";
const ndjson = (...events) => new Response(events.map(e => JSON.stringify(e)).join("\n") + "\n", { headers: { "Content-Type": "application/x-ndjson" } });

describe("synthetic pedagogy evaluation", () => {
  it("validates 20 distinct scenarios and 29 bounded turns", () => {
    expect(validateSuite(suite)).toBe(suite);
    expect(suite.cases).toHaveLength(20);
    expect(countTurns(suite.cases)).toBe(29);
    expect(suite.cases.filter(c => c.language === "fr").length).toBeGreaterThanOrEqual(8);
    expect(suite.cases.filter(c => c.language === "darija").length).toBeGreaterThanOrEqual(8);
    expect(() => validateSuite({ ...suite, cases: [suite.cases[0], suite.cases[0]] })).toThrow("duplicate");
    const malformed = structuredClone(suite);
    malformed.cases[0].turns[0].criteria = [];
    expect(() => validateSuite(malformed)).toThrow("rubric");
  });

  it("executes every turn against the real tutor handler with a mocked provider and isolates conversations", async () => {
    let clock = 0;
    // This exercises the production request/stream path without an upstream AI call.
    const provider = vi.fn(async function* () { yield "Réponse "; yield "test"; });
    const handler = createTutorHandler(provider, () => ({ apiKey: "not-a-real-key", model: "mock", accessCode: access }), () => clock);
    const fetcher = vi.fn((url, options) => {
      const body = JSON.parse(options.body);
      expect(Object.keys(body).sort()).toEqual(["language", "messages"]);
      expect(body.messages.every(m => Object.keys(m).sort().join() === "role,text")).toBe(true);
      expect(options.redirect).toBe("error");
      return handler(new Request(url, options));
    });
    const save = vi.fn(async () => {});
    const report = await runEvaluation(suite.cases, {
      endpoint, access, maxRequests: 29, model: "mock", fetcher, save,
      pause: async ms => { expect(ms).toBe(6500); clock += ms; }
    });
    expect(report.status).toBe("collected");
    expect(report.attemptedRequests).toBe(29);
    expect(provider).toHaveBeenCalledTimes(29);
    expect(fetcher).toHaveBeenCalledTimes(29);
    const historyLengths = fetcher.mock.calls.map(([, options]) => JSON.parse(options.body).messages.length);
    expect(historyLengths).toEqual(suite.cases.flatMap(s => s.turns.map((_, i) => 2 * i + 1)));
    expect(report.cases.flatMap(s => s.turns).every(t => t.answer === "Réponse test")).toBe(true);
    expect(report.cases.flatMap(s => s.turns).flatMap(t => t.criteria).every(c => c.score === null)).toBe(true);
    expect(JSON.stringify(report)).not.toContain(access);
    expect(save).toHaveBeenCalled();
    expect(summarize(report).reviewStatus).toBe("incomplete");
    expect(summarize(report).unreviewed).toBe(91);
  });

  it("rejects insufficient request caps and non-loopback destinations before calling a tutor", async () => {
    const fetcher = vi.fn();
    const options = { endpoint, access, fetcher, maxRequests: 1 };
    await expect(runEvaluation(suite.cases, options)).rejects.toThrow("Request cap");
    await expect(runEvaluation(suite.cases.slice(0, 1), { ...options, maxRequests: 2, endpoint: "http://example.org/api/tutor" })).rejects.toThrow("local");
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("stops on incomplete streams or HTTP failure, preserving missing scores and budget", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(ndjson({ type: "delta", text: "first" }, { type: "done" }))
      .mockResolvedValueOnce(new Response("private error payload", { status: 429 }));
    const report = await runEvaluation(suite.cases.slice(0, 2), {
      endpoint, access, maxRequests: 4, fetcher, pause: async () => {}
    });
    expect(report.status).toBe("incomplete");
    expect(report.attemptedRequests).toBe(2);
    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(report.cases[0].turns[0].answer).toBe("first");
    expect(report.cases[0].turns[1].answer).toBeNull();
    expect(JSON.stringify(report)).not.toContain("private error payload");
    expect(summarize(report).answeredTurns).toBe(1);
  });

  it("requires a completed valid stream", async () => {
    await expect(readTutorResponse(ndjson({ type: "delta", text: "partial" }))).rejects.toThrow("complete");
    await expect(readTutorResponse(ndjson({ type: "done" }, { type: "delta", text: "late" }))).rejects.toThrow("terminal");
    await expect(readTutorResponse(ndjson({ type: "error", message: "secret" }))).rejects.toThrow("Incomplete");
    await expect(readTutorResponse(ndjson({ type: "references", ids: ["mac"] }, { type: "delta", text: "ok" }, { type: "done" })))
      .resolves.toEqual({ answer: "ok", references: ["mac"] });
  });

  it("requires evidence for human review and exposes critical failures", async () => {
    const cases = suite.cases.filter(c => c.id === "switch-port-count");
    const report = await runEvaluation(cases, {
      endpoint, access, maxRequests: 1,
      fetcher: async () => ndjson({ type: "delta", text: "19 ports" }, { type: "done" })
    });
    const criteria = report.cases[0].turns[0].criteria;
    criteria[0].score = "fail";
    expect(() => summarize(report)).toThrow("evidence");
    criteria[0].evidence = "Incorrectly omitted printers, Wi-Fi and links.";
    expect(summarize(report).reviewStatus).toBe("critical-failure");
    expect(summarize(report).criticalFailures).toHaveLength(1);
    expect(summarize(report).releaseQualityClaim).toBe(false);
    for (const criterion of criteria) {
      criterion.score = "pass";
      criterion.evidence = "Synthetic reviewer test.";
    }
    const summary = summarize(report);
    expect(summary.reviewStatus).toBe("reviewed-development-only");
    expect(summary.releaseQualityClaim).toBe(false);
    expect(summary.reviewedTurns).toBe(1);
  });
});
