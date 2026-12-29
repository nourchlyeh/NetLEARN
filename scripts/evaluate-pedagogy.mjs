import { readFile, writeFile, mkdir, mkdtemp } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as wait } from "node:timers/promises";

const fixtureUrl = new URL("../tests/fixtures/tutor-pedagogy-realistic.json", import.meta.url);
const categories = ["technical", "language", "pedagogy", "relevance", "grading"];
const nonempty = value => typeof value === "string" && value.trim().length > 0;
const assert = (condition, reason) => { if (!condition) throw new Error(reason); };

export function validateSuite(suite) {
  assert(suite?.version === 1 && nonempty(suite.purpose) && Array.isArray(suite.cases) && suite.cases.length, "Invalid suite.");
  const ids = new Set();
  for (const scenario of suite.cases) {
    assert(typeof scenario.id === "string" && /^[a-z0-9-]+$/.test(scenario.id) && !ids.has(scenario.id), "Invalid or duplicate case ID.");
    ids.add(scenario.id);
    assert(["fr", "darija"].includes(scenario.language) && nonempty(scenario.topic), "Invalid language or topic.");
    assert(Array.isArray(scenario.turns) && scenario.turns.length >= 1 && scenario.turns.length <= 10, "Invalid turn count.");
    for (const turn of scenario.turns) {
      assert(nonempty(turn.student) && turn.student.length <= 1000, "Invalid student prompt.");
      assert(Array.isArray(turn.criteria) && turn.criteria.length >= 1, "Missing rubric.");
      for (const rubric of turn.criteria) {
        assert(categories.includes(rubric.category) && nonempty(rubric.criterion) && typeof rubric.critical === "boolean", "Invalid rubric.");
      }
      assert(turn.criteria.some(rubric => rubric.category === "language"), "Missing language criterion.");
    }
  }
  return suite;
}

export const countTurns = cases => cases.reduce((sum, scenario) => sum + scenario.turns.length, 0);
const countCriteria = cases => cases.reduce((sum, scenario) => sum + scenario.turns.reduce((n, t) => n + t.criteria.length, 0), 0);

export async function readTutorResponse(response) {
  assert(response.ok, "Tutor HTTP status " + response.status + "; no automatic retry.");
  assert(response.headers.get("content-type")?.includes("application/x-ndjson") && response.body, "Unexpected response type.");
  let raw = "", bytes = 0;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  for await (const chunk of response.body) {
    bytes += chunk.byteLength;
    assert(bytes <= 200000, "Tutor response exceeds transport budget.");
    raw += decoder.decode(chunk, { stream: true });
  }
  raw += decoder.decode();
  let answer = "", done = false, referenced = false;
  let references = [];
  for (const line of raw.split("\n")) {
    if (!line.trim()) continue;
    assert(!done, "Event after terminal completion.");
    let event;
    try { event = JSON.parse(line); }
    catch { throw new Error("Malformed tutor event."); }
    if (event?.type === "references") {
      assert(!answer && !referenced && Array.isArray(event.ids) && event.ids.length >= 1 && event.ids.length <= 16 && event.ids.every(id => typeof id === "string"), "Invalid reference event.");
      referenced = true; references = event.ids;
    } else if (event?.type === "delta") {
      assert(nonempty(event.text) || (typeof event.text === "string" && event.text.length > 0), "Invalid response delta.");
      answer += event.text;
      assert(answer.length <= 12000, "Tutor response exceeds text budget.");
    } else if (event?.type === "done") {
      done = true;
    } else {
      throw new Error("Incomplete or unsupported tutor event.");
    }
  }
  assert(done && nonempty(answer), "Tutor did not complete a nonempty answer.");
  return { answer, references };
}

function newReport(cases, model) {
  return {
    version: 1, kind: "live-pedagogy-development", declaredModel: model || "unrecorded",
    startedAt: new Date().toISOString(), status: "incomplete", attemptedRequests: 0,
    cases: cases.map(scenario => ({
      id: scenario.id, language: scenario.language, topic: scenario.topic,
      turns: scenario.turns.map(({ student, criteria }) => ({
        student, answer: null, references: [], criteria: criteria.map(c => ({ ...c, score: null, evidence: "" }))
      }))
    }))
  };
}

// Injectable transport and clock for free offline tests. CLI always uses loopback,
// a real request cap, and a pause that respects the current server request limit.
export async function runEvaluation(cases, { endpoint, access, maxRequests, model, fetcher = fetch, pause = wait, save = async () => {} }) {
  assert(Number.isInteger(maxRequests) && maxRequests >= countTurns(cases), "Request cap is below the selected suite size. Select fewer cases or explicitly raise the cap.");
  assert(/^[A-Za-z0-9_-]{24,128}$/.test(access ?? ""), "A valid local tutor access code is required.");
  const url = new URL(endpoint);
  assert(url.protocol === "http:" && url.hostname === "127.0.0.1" && !url.username && !url.password && url.pathname === "/api/tutor" && !url.search && !url.hash, "Only the local NetLEARN tutor endpoint is allowed.");
  const report = newReport(cases, model);
  await save(report);
  try {
    for (const scenario of report.cases) {
      const messages = [];
      for (const turn of scenario.turns) {
        if (report.attemptedRequests > 0) await pause(6500);
        assert(report.attemptedRequests < maxRequests, "Request cap exceeded.");
        messages.push({ role: "student", text: turn.student });
        assert(messages.reduce((sum, m) => sum + m.text.length, 0) <= 24000, "Conversation exceeds history budget.");
        report.attemptedRequests++;
        // Persist the attempted call count before making a paid call.
        await save(report);
        const result = await fetcher(url, {
          method: "POST", redirect: "error",
          headers: { "Content-Type": "application/json", "X-NetLEARN-Access": access },
          signal: AbortSignal.timeout(70000),
          body: JSON.stringify({ language: scenario.language, messages })
        });
        const { answer, references } = await readTutorResponse(result);
        assert(!answer.includes(access), "Tutor response contained the access code; stopped without recording it.");
        turn.answer = answer;
        turn.references = references;
        messages.push({ role: "tutor", text: answer });
        await save(report);
      }
    }
    report.status = "collected";
  } catch {
    // Never include raw response errors, headers, URLs or credentials in a report.
    report.status = "incomplete";
    report.error = "Collection stopped on a request, stream, or save failure. Review local server status and collected turns before starting again.";
  }
  report.finishedAt = new Date().toISOString();
  await save(report);
  return report;
}

// A human reviewer scores every criterion against the recorded answer; the script
// only counts those explicit judgments, never invents a pedagogical score.
export function summarize(report) {
  assert(report?.version === 1 && report.kind === "live-pedagogy-development" && Array.isArray(report.cases) && report.cases.length, "Invalid report.");
  const byCategory = Object.fromEntries(categories.map(key => [key, { pass: 0, fail: 0, unreviewed: 0 }]));
  const byLanguage = Object.fromEntries(["fr", "darija"].map(key => [key, { pass: 0, fail: 0, unreviewed: 0 }]));
  const criticalFailures = [];
  let unansweredTurns = 0, reviewedTurns = 0, totalCriteria = 0;
  for (const scenario of report.cases) {
    assert(byLanguage[scenario.language] && Array.isArray(scenario.turns) && scenario.turns.length, "Invalid report case.");
    for (const [index, turn] of scenario.turns.entries()) {
      const answered = nonempty(turn.answer);
      if (!answered) unansweredTurns++;
      assert(Array.isArray(turn.criteria) && turn.criteria.length, "Invalid report rubric.");
      let fullyReviewed = answered;
      for (const rubric of turn.criteria) {
        assert(categories.includes(rubric.category) && typeof rubric.critical === "boolean" && nonempty(rubric.criterion), "Invalid report criterion.");
        assert([null, "pass", "fail"].includes(rubric.score), "Scores must be null, pass, or fail.");
        assert(rubric.score === null || (answered && nonempty(rubric.evidence)), "A scored criterion requires an answer and reviewer evidence.");
        totalCriteria++;
        const status = rubric.score ?? "unreviewed";
        byCategory[rubric.category][status]++;
        byLanguage[scenario.language][status]++;
        if (status === "unreviewed") fullyReviewed = false;
        if (rubric.critical && status === "fail") criticalFailures.push({ caseId: scenario.id, turn: index + 1, criterion: rubric.criterion });
      }
      if (fullyReviewed) reviewedTurns++;
    }
  }
  const total = Object.values(byCategory).reduce((acc, row) => ({ pass: acc.pass + row.pass, fail: acc.fail + row.fail, unreviewed: acc.unreviewed + row.unreviewed }), {pass:0, fail:0, unreviewed:0});
  return {
    cases: report.cases.length, answeredTurns: countTurns(report.cases) - unansweredTurns,
    reviewedTurns, totalCriteria, ...total, byCategory, byLanguage, criticalFailures,
    reviewStatus: criticalFailures.length ? "critical-failure" : unansweredTurns || total.unreviewed || report.status !== "collected" ? "incomplete" : "reviewed-development-only",
    // A named development suite is not an independent confirmation of release readiness.
    releaseQualityClaim: false
  };
}

async function main(args) {
  const usage = "Usage: node scripts/evaluate-pedagogy.mjs [--validate | --live --max-requests N [--case ID ...] [--port N] | --score REPORT.json]";
  if (args.includes("--help")) { console.log(usage); return; }
  if (args[0] === "--score") {
    assert(args.length === 2, usage);
    console.log(JSON.stringify(summarize(JSON.parse(await readFile(args[1], "utf8"))), null, 2));
    return;
  }
  const suite = validateSuite(JSON.parse(await readFile(fixtureUrl, "utf8")));
  if (!args.length || (args.length === 1 && args[0] === "--validate")) {
    console.log(`${suite.cases.length} cases / ${countTurns(suite.cases)} turns / ${countCriteria(suite.cases)} criteria. Fixtures valid; no network calls.`);
    return;
  }
  assert(args[0] === "--live", usage);
  let maxRequests, port = 3000;
  const selected = [];
  for (let i = 1; i < args.length; i += 2) {
    const flag = args[i], value = args[i + 1];
    assert(nonempty(value), usage);
    if (flag === "--max-requests") maxRequests = Number(value);
    else if (flag === "--case") selected.push(value);
    else if (flag === "--port") port = Number(value);
    else throw new Error(usage);
  }
  assert(Number.isInteger(port) && port > 0 && port <= 65535, "Invalid local port.");
  const cases = selected.length ? suite.cases.filter(c => selected.includes(c.id)) : suite.cases;
  assert(!selected.some(id => !cases.some(c => c.id === id)), "Unknown case ID.");
  assert(Number.isInteger(maxRequests) && maxRequests >= countTurns(cases), "Explicit --max-requests must cover the selected turns.");
  const access = process.env.NETLEARN_TUTOR_ACCESS_CODE;
  assert(/^[A-Za-z0-9_-]{24,128}$/.test(access ?? ""), "Set NETLEARN_TUTOR_ACCESS_CODE in your local environment.");
  assert(process.env.NETLEARN_ENABLE_LIVE_AI === "true", "Live evaluation requires NETLEARN_ENABLE_LIVE_AI=true.");
  const parent = join(process.cwd(), "test-results");
  await mkdir(parent, { recursive: true });
  const dir = await mkdtemp(join(parent, "pedagogy-"));
  const path = join(dir, "report.json");
  console.log(`Collecting ${cases.length} cases / maximum ${countTurns(cases)} paid tutor requests. Report: ${path}`);
  const report = await runEvaluation(cases, {
    endpoint: `http://127.0.0.1:${port}/api/tutor`, access, maxRequests, model: process.env.OPENAI_MODEL,
    save: result => writeFile(path, JSON.stringify(result, null, 2) + "\n", { mode: 0o600 })
  });
  console.log(report.status === "collected" ? "Collected responses; human review is still required." : report.error);
  if (report.status !== "collected") process.exitCode = 1;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main(process.argv.slice(2)).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
