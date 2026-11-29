import { evaluateReadiness } from "@0xbuff/retention";

const day = 86_400_000;
const policy = {
  schemaVersion: 1,
  algorithmVersion: "1",
  policyId: "deck",
  policyVersion: "v1",
  scheduling: {
    intervalsDays: [1, 3, 7],
    retryDays: 1,
    maintenanceDays: 30,
    supportAfterMisses: 2,
    longProbeAction: "restart",
    dateArithmetic: "elapsed_milliseconds",
  },
};
const event = {
  schemaVersion: 1,
  kind: "practice_observation",
  scopeId: "deck",
  conceptId: "binary-search",
  eventId: "review-1",
  sequence: 0,
  atMs: 0,
  sessionId: "session-1",
  outcome: "pass",
};
function value(result) {
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.value;
}

const eligible = {
  ...policy,
  eligibility: {
    eligibilityPolicyVersion: "v1",
    minSuccesses: 2,
    minSessions: 2,
    minSpanMs: day,
    requireFresh: true,
    maxHints: 0,
    minLadder: 3,
    onFailure: "reset",
    onNonqualifying: "ignore",
  },
};
function credited(sequence, atMs) {
  return {
    ...event,
    kind: "eligible_credited_retrieval",
    sequence,
    atMs,
    eventId: "credit-" + sequence,
    sessionId: "credited-session-" + sequence,
    creditDecisionId: "decision-" + sequence,
    decisionVersion: 1,
    eligibilityPolicyVersion: "v1",
    fresh: true,
    hints: 0,
    ladder: 3,
  };
}
const first = credited(1, day);
const second = credited(2, 2 * day);
const before = value(evaluateReadiness(eligible, "deck", "binary-search", [event, first], 2 * day));
const after = value(evaluateReadiness(eligible, "deck", "binary-search", [event, first, second], 2 * day));
console.log(before.readiness, before.qualifyingSuccesses, after.readiness, after.qualifyingSuccesses);
