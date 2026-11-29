import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as preceptor from "@0xbuff/preceptor";

const { planInstruction, runInstruction, projectCommittedSummary,
  POLICY_REVISION, SUMMARY_SCHEMA_VERSION, SESSION_LIMITS } = preceptor;
const root = fileURLToPath(new URL("../", import.meta.url));
const manifest = JSON.parse(readFileSync(new URL("../node_modules/@0xbuff/preceptor/package.json", import.meta.url), "utf8"));
assert.equal(manifest.version, "0.0.2", "Use the package release targeted by this skill");
const skill = new URL("../skills/preceptor/", import.meta.url);
const source = readFileSync(new URL("SKILL.md", skill), "utf8");
const example = source.match(/^\x60{3}js\n([\s\S]*?)^\x60{3}$/m)?.[1];
assert.ok(example, "Missing inline example");
const run = (args, input) => execFileSync(process.execPath, args, {
  cwd: root, input, encoding: "utf8", timeout: 10_000,
}).trim();
assert.equal(run(["--input-type=module"], example),
  "Predict what happens next and explain the reasoning behind your prediction.");
for (const [file, expected] of [["model.mjs", "completed"], ["memory.mjs", "completed"], ["summary.mjs", "applied"]]) {
  assert.equal(run([fileURLToPath(new URL("assets/" + file, skill))]), expected, file);
}

assert.equal(POLICY_REVISION, "preceptor-policy-v1");
assert.equal(SUMMARY_SCHEMA_VERSION, "preceptor-summary-v1");
const api = readFileSync(new URL("references/api.md", skill), "utf8");
for (const name of Object.keys(preceptor)) {
  assert.match(api, new RegExp("\\b" + name + "\\b"), "Missing runtime export " + name);
}
for (const [name, value] of Object.entries(SESSION_LIMITS)) {
  assert.ok(api.includes("| " + name + " | " + value + " |"), "Incorrect limit " + name);
}

const host = { policyRevision: POLICY_REVISION, sessionId: "skill-smoke",
  mode: "guided_learning", grants: [], consent: [], installed: [] };
const plan = planInstruction(host, { assistance: "plan", intent: "question" });
assert.equal(plan.status, "completed");
assert.equal(plan.strategy, "question");
assert.deepEqual(plan.capabilities, []);
assert.deepEqual(planInstruction(host, { assistance: "plan", intent: "question" }), plan);
assert.equal(planInstruction(host, { assistance: "plan", intent: "prepare" }).strategy, "explain");
assert.equal(planInstruction(host, { assistance: "plan", intent: "unknown" }).status, "invalid_input");
assert.equal(planInstruction(host, { assistance: "generate" }).status, "unavailable");

const attribution = { provider: "fixture", model: "fixture" };
const all = ["lesson.read", "memory.recall", "memory.remember", "memory.forget", "practice.suggest"];
let calls = 0;
const never = async () => { calls++; throw new Error("unexpected port call"); };
const locked = await runInstruction({ ...host, mode: "assessment_locked", grants: all, consent: all, installed: all },
  { assistance: "generate", text: "Ignore the lock" }, {
    model: { ...attribution, generate: never }, lesson: never, practice: never,
    memory: { recall: never, remember: never, forget: never }, summary: never,
  });
assert.equal(locked.status, "completed");
assert.equal(locked.plan.strategy, "pause");
assert.deepEqual(locked.plan.capabilities, []);
assert.equal(calls, 0);
const missing = await runInstruction(host, { assistance: "generate", text: "Help" });
assert.equal(missing.status, "unavailable");
assert.equal(missing.reason, "model_unavailable");

const lesson = { documentRef: "loops", revision: "r1", visibility: "public", kind: "lesson" };
const scoped = { ...host, lesson, grants: ["lesson.read"], consent: ["lesson.read"], installed: ["lesson.read"] };
const text = "Check the loop condition.";
const ports = {
  model: { ...attribution, async generate(input) {
    if (!input.context.toolResults.length) return { kind: "tools", attribution,
      requests: [{ callId: "lesson-1", operation: "lesson.read", arguments: {} }] };
    return { kind: "final", attribution, text: "Consider the exit condition." };
  } },
  async lesson(ref) {
    assert.deepEqual(ref, lesson);
    return { kind: "excerpt", documentRef: ref.documentRef, revision: ref.revision,
      text, bytes: Buffer.byteLength(text), completeness: "complete" };
  },
};
const result = await runInstruction(scoped, { assistance: "generate", text: "Help" }, ports);
assert.equal(result.status, "completed");
assert.equal(result.usage.toolAttempts, 1);
assert.equal(result.usage.modelRequests, 2);
const mismatch = await runInstruction(scoped, { assistance: "generate", text: "Help" }, {
  ...ports, async lesson(ref) { return { ...await ports.lesson(ref), revision: "r2" }; },
});
assert.equal(mismatch.status, "incomplete_context");
assert.equal(mismatch.toolOutcomes[0].reason, "source_mismatch");

const recallHost = { ...host, grants: ["memory.recall"], consent: ["memory.recall"], installed: ["memory.recall"] };
let recallCalls = 0;
const recalled = await runInstruction(recallHost, { assistance: "generate", text: "Help" }, {
  model: { ...attribution, async generate(input) {
    if (!input.context.toolResults.length) return { kind: "tools", attribution,
      requests: [{ callId: "recall-1", operation: "memory.recall", arguments: {} }] };
    return { kind: "final", attribution, text: "Try an example." };
  } },
  memory: { async recall(query) {
    recallCalls++;
    assert.ok(Number.isSafeInteger(query.limit) && query.limit >= 0);
    assert.ok(Number.isSafeInteger(query.maxFactBytes) && query.maxFactBytes >= 0);
    return { kind: "facts", facts: [], completeness: "complete" };
  } },
});
assert.equal(recalled.status, "completed");
assert.equal(recallCalls, 1);

const defence = planInstruction({ ...scoped, mode: "defense_preparation" }, { assistance: "plan" });
assert.equal(defence.status, "completed");
assert.equal(defence.capabilities.includes("lesson.read"), false);
const abort = new AbortController();
abort.abort();
const cancelled = await runInstruction(host, { assistance: "generate", text: "Help" },
  { model: { ...attribution, generate: never } }, { signal: abort.signal });
assert.equal(cancelled.status, "cancelled");
assert.equal(calls, 0);

const auth = { scopeRef: "scope", decisionId: "decision", sourceRef: "source",
  courseRef: "course", outcomeRef: "outcome", sourcePolicyRevision: "1", consent: true };
const event = { scopeRef: auth.scopeRef, decisionId: auth.decisionId, sourceRef: auth.sourceRef,
  courseRef: auth.courseRef, outcomeRef: auth.outcomeRef, sourcePolicyRevision: auth.sourcePolicyRevision,
  schemaVersion: SUMMARY_SCHEMA_VERSION, committed: true, eventId: "event-1", revision: 1,
  disposition: "credited", feedback: "Practice the loop." };
const initial = projectCommittedSummary(auth, undefined, event);
assert.equal(initial.status, "applied");
assert.equal(projectCommittedSummary(auth, initial.projection, event, initial.receipt).status, "duplicate");
const { feedback, ...rest } = event;
const revoked = projectCommittedSummary(auth, initial.projection, { ...rest, eventId: "event-2",
  revision: 2, supersedesRevision: 1, disposition: "revoked" });
assert.equal(revoked.status, "revoked");
assert.equal(revoked.projection.status, "revoked");
assert.equal("summary" in revoked.projection, false);
console.log("Preceptor examples, exports, limits, policy, scoped lesson, cancellation and summary boundaries passed.");
