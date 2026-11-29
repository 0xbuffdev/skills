import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import * as retention from "@0xbuff/retention";

const root = fileURLToPath(new URL("../", import.meta.url));
const manifest = JSON.parse(readFileSync(new URL("../node_modules/@0xbuff/retention/package.json", import.meta.url), "utf8"));
assert.equal(manifest.version, "0.0.2", "Use the package release targeted by this skill");
const skill = new URL("../skills/retention/", import.meta.url);
const source = readFileSync(new URL("SKILL.md", skill), "utf8");
const example = source.match(/^\x60{3}js\n([\s\S]*?)^\x60{3}$/m)?.[1];
assert.ok(example, "Missing inline minimal example");
const run = (args, input) => execFileSync(process.execPath, args, {
  cwd: root, input, encoding: "utf8", timeout: 10_000,
}).trim();
assert.equal(run(["--input-type=module"], example), "binary-search 86400000 ordinary");
for (const [file, output] of [
  ["scheduling.mjs", "86400000 345600000"],
  ["replay.mjs", "1 DUE_PASS"],
  ["readiness.mjs", "developing 1 candidate_ready 2"],
  ["priority.mjs", "binary-search:5 sorting:0"],
]) assert.equal(run([fileURLToPath(new URL("assets/" + file, skill))]), output, file);

const { validatePolicy, validateEvents, rebuildReview, advanceReview, evaluateReadiness, scheduleDue, explainReview } = retention;
const api = readFileSync(new URL("references/api.md", skill), "utf8");
for (const name of Object.keys(retention)) assert.match(api, new RegExp("\\b" + name + "\\b"));
const day = 86_400_000;
const policy = { schemaVersion: 1, algorithmVersion: "1", policyId: "deck", policyVersion: "v1",
  scheduling: { intervalsDays: [1, 3, 7], retryDays: 1, maintenanceDays: 30,
    supportAfterMisses: 2, longProbeAction: "restart", dateArithmetic: "elapsed_milliseconds" } };
const event = { schemaVersion: 1, kind: "practice_observation", scopeId: "deck", conceptId: "binary-search",
  eventId: "review-1", sequence: 0, atMs: 0, sessionId: "session-1", outcome: "pass" };
function unwrap(result) { assert.equal(result.ok, true, JSON.stringify(result)); return result.value; }
function fails(result) { assert.equal(result.ok, false); assert.ok(result.errors.length); }
unwrap(validatePolicy(policy));
fails(validatePolicy({ ...policy, scheduling: { ...policy.scheduling, intervalsDays: [0] } }));
assert.equal(unwrap(validateEvents("deck", [event, { ...event }])).length, 1);
fails(validateEvents("deck", [event, { ...event, outcome: "fail" }]));
fails(validateEvents("other", [event]));
const initial = unwrap(rebuildReview(policy, "deck", [event], day - 1));
assert.equal(unwrap(scheduleDue(policy, "deck", initial, day - 1)).length, 0);
fails(scheduleDue(policy, "deck", initial, day));
const due = unwrap(rebuildReview(policy, "deck", [event], day));
assert.equal(unwrap(scheduleDue(policy, "deck", due, day))[0].conceptId, "binary-search");
assert.equal(unwrap(scheduleDue(policy, "deck", due, day, [], 0)).length, 0);
fails(scheduleDue(policy, "deck", due, day, [{ kind: "prerequisite", fromConceptId: "binary-search", toConceptId: "binary-search" }], 0));
const appended = [{ ...event, eventId: "review-2", sequence: 1, atMs: day }];
const next = unwrap(advanceReview(policy, "deck", due.identity, [event], appended, day));
assert.deepEqual(next, unwrap(rebuildReview(policy, "deck", [event, ...appended], day)));
fails(advanceReview(policy, "deck", due.identity, [], appended, day));
assert.equal(unwrap(explainReview(next)).concepts[0].practiceReasons.at(-1).code, "DUE_PASS");
const deletion = { schemaVersion: 1, kind: "review_event_deletion", scopeId: "deck", conceptId: "binary-search",
  eventId: "delete-1", sequence: 1, atMs: day, targetEventId: event.eventId };
const removed = unwrap(rebuildReview(policy, "deck", [event, deletion], day));
assert.equal(removed.appliedEventIds.length, 0);
assert.equal(removed.concepts[0].scheduleState, "unobserved");
const eligible = { ...policy, eligibility: { eligibilityPolicyVersion: "v1", minSuccesses: 1, minSessions: 1,
  minSpanMs: 0, requireFresh: true, maxHints: 0, minLadder: 3, onFailure: "reset", onNonqualifying: "ignore" } };
const practice = { ...event, fresh: true, hints: 0, ladder: 3 };
const candidate = unwrap(evaluateReadiness(eligible, "deck", "binary-search", [practice], day));
assert.equal(candidate.readiness, "unknown");
assert.equal(candidate.qualifyingSuccesses, 0);
const credit = { ...practice, kind: "eligible_credited_retrieval", eventId: "credit-1", sequence: 1,
  creditDecisionId: "decision-1", decisionVersion: 1, eligibilityPolicyVersion: "v1" };
assert.equal(unwrap(evaluateReadiness(eligible, "deck", "binary-search", [practice, credit], day)).readiness, "candidate_ready");
const correction = { schemaVersion: 1, kind: "credited_decision_correction", scopeId: "deck", conceptId: "binary-search",
  eventId: "correct-1", sequence: 2, atMs: day, supersedesDecisionId: credit.creditDecisionId,
  replacementDecisionId: "decision-2", decisionVersion: 2, reasonCode: "fixture",
  replacement: { sessionId: credit.sessionId, outcome: "fail", fresh: true, hints: 0, ladder: 3, eligibilityPolicyVersion: "v1" } };
const corrected = unwrap(evaluateReadiness(eligible, "deck", "binary-search", [practice, credit, correction], day));
assert.equal(corrected.readiness, "developing");
assert.equal(corrected.qualifyingSuccesses, 0);
const revoke = { schemaVersion: 1, kind: "credited_decision_revocation", scopeId: "deck", conceptId: "binary-search",
  eventId: "revoke-1", sequence: 2, atMs: day, supersedesDecisionId: credit.creditDecisionId, reasonCode: "fixture" };
assert.equal(unwrap(evaluateReadiness(eligible, "deck", "binary-search", [practice, credit, revoke], day)).readiness, "unknown");
assert.equal(unwrap(evaluateReadiness(policy, "deck", "binary-search", [practice], day)), null);
console.log("Retention examples, exports, policy, identity, replay, ranking, deletion and eligibility checks passed.");
