import { rebuildReview } from "@0xbuff/retention";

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

const early = { ...event, eventId: "early", sequence: 1, atMs: day / 2 };
const onDue = { ...event, eventId: "due", sequence: 2, atMs: day };
const history = [event, early];
const before = value(rebuildReview(policy, "deck", history, day));
const after = value(rebuildReview(policy, "deck", [...history, onDue], day));
console.log(before.concepts[0].dueAtMs, after.concepts[0].dueAtMs);
