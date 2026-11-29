import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  ASSAY_SCHEMA_VERSION, ASSAY_EVALUATOR_VERSION, CONTRACT_LIMITS,
  createAssessmentDefinition, createEvidenceBundle, createReferenceRecord,
  evaluate, projectPublicResult, verifyAssessmentDefinition, verifyEvidenceBundle,
  decodeSerializedRecord, collectObservations,
} from "@0xbuff/assay";

const root = fileURLToPath(new URL("../", import.meta.url));
const manifest = JSON.parse(readFileSync(new URL("../node_modules/@0xbuff/assay/package.json", import.meta.url), "utf8"));
assert.equal(manifest.version, "0.0.2", "Use the package release targeted by this skill");
const skill = new URL("../skills/assay/", import.meta.url);
const source = readFileSync(new URL("SKILL.md", skill), "utf8");
const example = source.match(/^\x60{3}js\n([\s\S]*?)^\x60{3}$/m)?.[1];
assert.ok(example, "Missing inline minimal example");
const run = (args, input) => execFileSync(process.execPath, args, {
  cwd: root, input, encoding: "utf8", timeout: 10_000,
}).trim();
assert.equal(run(["--input-type=module"], example), "pass");
for (const [file, output] of [
  ["execution.mjs", "pass"], ["collection.mjs", "pass"], ["protected.mjs", "pass withheld"],
]) {
  assert.equal(run([fileURLToPath(new URL("assets/" + file, skill))]), output, file);
}

assert.equal(ASSAY_SCHEMA_VERSION, 4);
assert.equal(ASSAY_EVALUATOR_VERSION, "v0.0.5");
const api = readFileSync(new URL("references/api.md", skill), "utf8");
for (const name of Object.keys(await import("@0xbuff/assay"))) {
  assert.match(api, new RegExp("\\b" + name + "\\b"), "Missing runtime export " + name);
}
for (const [name, value] of Object.entries(CONTRACT_LIMITS)) {
  const line = api.split("\n").find((line) => line.startsWith("| ") && line.includes(name) && line.includes("| " + value));
  assert.ok(line, "Missing documented limit " + name);
}

function unwrap(result) {
  assert.equal(result.ok, true, JSON.stringify(result));
  return result.value;
}
const exact = (id, value = "ok", mode = "required", visibility = "public") => ({
  id, mode, visibility, kind: "exact_text", parameters: { expected: { type: "literal", value } },
});
const criterion = (id) => ({ kind: "criterion", id });
const draft = (criteria, groups = [{ id: "root", operator: "all", children: criteria.filter(c => c.mode === "required").map(c => criterion(c.id)) }]) => ({
  schemaVersion: 4, assessmentId: "skill-smoke", revision: "rev1",
  policyVersion: "composed-required-v1", criteria,
  composition: { rootGroupId: "root", groups },
});
const define = (criteria, groups) => unwrap(createAssessmentDefinition(draft(criteria, groups)));
const text = (id, value = "ok", completeness = "complete") => ({
  criterionId: id, evidenceRef: id + "-obs", kind: "text", completeness, value,
});
const seal = (definition, observations, artifactDigest) => unwrap(createEvidenceBundle(definition, {
  schemaVersion: 4, observations, ...(artifactDigest ? { artifactDigest } : {}),
}));
const check = (definition, observations, outcome, reason, references) => {
  const result = evaluate(definition, seal(definition, observations), references);
  assert.equal(result.outcome, outcome);
  if (reason) assert.equal(result.findings[0].reasonCode, reason);
  return result;
};

const definition = define([exact("out")]);
check(definition, [text("out")], "pass", "MATCH");
check(definition, [text("out", "wrong")], "fail", "VALUE_MISMATCH");
check(definition, [], "inconclusive", "EVIDENCE_MISSING");
check(definition, [text("out", "ok", "truncated")], "inconclusive", "EVIDENCE_TRUNCATED");
const evidence = seal(definition, [text("out")]);
assert.equal(verifyAssessmentDefinition(definition).ok, true);
assert.equal(verifyEvidenceBundle(definition, evidence).ok, true);
assert.equal(evaluate({ ...definition, revision: "rev2" }, evidence).outcome, "invalid_definition");
assert.equal(evaluate(definition, { ...evidence, observations: [text("out", "changed")] }).outcome, "invalid_evidence");
assert.equal(decodeSerializedRecord('{"a":1,"a":2}').ok, false);
const full = evaluate(definition, evidence);
assert.deepEqual(unwrap(projectPublicResult(definition, full)).findings.map(x => x.reason), ["match"]);
assert.deepEqual(projectPublicResult(definition, { ...full, outcome: "fail" }), { ok: false, reasonCode: "PUBLIC_PROJECTION_REJECTED" });

const range = define([{
  id: "voltage", mode: "required", visibility: "public", kind: "number_range",
  parameters: { expected: { type: "literal", value: { min: 98, max: 102, minInclusive: true, maxInclusive: true } }, unit: "mV" },
}]);
const measured = { criterionId: "voltage", evidenceRef: "v-obs", kind: "number", completeness: "complete", value: 102, unit: "mV" };
check(range, [measured], "pass", "MATCH");
check(range, [{ ...measured, value: 103 }], "fail", "VALUE_MISMATCH");
assert.equal(createEvidenceBundle(range, { schemaVersion: 4, observations: [{ ...measured, unit: "V" }] }).ok, false);

const composed = define([exact("status"), exact("json"), exact("text")], [
  { id: "root", operator: "all", children: [criterion("status"), { kind: "group", id: "format" }] },
  { id: "format", operator: "any", children: [criterion("json"), criterion("text")] },
]);
const alternatives = check(composed, [text("status"), text("text")], "pass");
assert.equal(alternatives.findings.length, 3);
check(composed, [text("status"), text("text", "bad"), text("json", "bad")], "fail");
check(composed, [text("status")], "inconclusive");

const selected = define([{ ...exact("stdout"), executionFact: "stdout" }]);
const output = { ...text("stdout"), executionFact: "stdout", origin: {
  kind: "independent", sourceRef: "fixture", runRef: "run1", termination: "timeout",
} };
check(selected, [output], "inconclusive", "EXECUTION_INCOMPLETE");
check(selected, [{ ...output, completeness: "truncated" }], "inconclusive", "EVIDENCE_TRUNCATED");

const reference = unwrap(createReferenceRecord({ schemaVersion: 4, referenceId: "private-answer", kind: "text", value: "fixture" }));
const restricted = { ...exact("hidden", "fixture", "advisory", "restricted"), parameters: {
  expected: { type: "reference", referenceId: reference.referenceId, referenceDigest: reference.referenceDigest },
} };
const protectedDefinition = define([exact("out"), restricted]);
const bundle = { schemaVersion: 4, definition: {
  assessmentId: protectedDefinition.assessmentId, revision: protectedDefinition.revision,
  revisionDigest: protectedDefinition.revisionDigest,
}, references: [reference] };
const protectedEvidence = seal(protectedDefinition, [text("out"), text("hidden", "fixture")]);
const result = evaluate(protectedDefinition, protectedEvidence, bundle);
assert.equal(result.outcome, "pass");
const projected = unwrap(projectPublicResult(protectedDefinition, result));
assert.equal(projected.outcome, "withheld");
assert.deepEqual(projected.findings.map(x => x.criterionId), ["out"]);
assert.deepEqual(Object.keys(projected.findings[0]).sort(), ["criterionId", "outcome", "reason"]);
assert.equal(evaluate(protectedDefinition, protectedEvidence, {
  ...bundle, references: [{ ...reference, value: "tampered" }],
}).outcome, "invalid_reference");
assert.equal(createAssessmentDefinition(draft([exact("secret", "fixture", "required", "restricted")])).ok, false);

const empty = seal(definition, []);
const controller = new AbortController();
controller.abort();
let calls = 0;
const cancelled = await collectObservations(definition, empty, { async observe() { calls++; throw new Error("unexpected invocation"); } }, { signal: controller.signal });
assert.equal(cancelled.ok, false);
assert.equal(cancelled.reasonCode, "OBSERVATION_CANCELLED");
assert.equal(calls, 0);
const noCall = await collectObservations(definition, evidence, { async observe() { calls++; throw new Error("unexpected invocation"); } });
assert.equal(noCall.ok, true);
assert.equal(noCall.receipt, null);
assert.equal(calls, 0);

const review = define([exact("out"), {
  id: "review", kind: "qualitative_review", mode: "advisory", visibility: "public",
  parameters: { reviewPolicyId: "readability", reviewPolicyVersion: "v1" },
}]);
const digest = "sha256:" + "a".repeat(64);
const reviewEvidence = seal(review, [
  { ...text("out"), origin: { kind: "independent", sourceRef: "fixture" } },
  { criterionId: "review", evidenceRef: "review-obs", completeness: "complete", kind: "qualitative_review",
    origin: { kind: "artifact", artifactDigest: digest, sourceRef: "fixture" },
    reviewPolicyId: "readability", reviewPolicyVersion: "v1",
    reviewer: { kind: "human", reviewerId: "reviewer1", reviewerVersion: "v1" },
    uncertainty: "low", feedback: "Use a descriptive name.", citations: [{ artifactRef: "solution", startByte: 0, endByte: 4 }],
  },
], digest);
const reviewed = evaluate(review, reviewEvidence);
assert.equal(reviewed.outcome, "pass");
assert.equal(reviewed.findings[1].reasonCode, "REVIEW_REQUIRED");
assert.equal(reviewed.findings[1].outcome, "inconclusive");
assert.deepEqual(reviewed.warnings, ["ADVISORY_UNRESOLVED"]);
console.log("Assay examples, runtime exports, limits, comparison, composition, integrity, collection, reviews and disclosure checks passed.");
