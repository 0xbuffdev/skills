import { advanceReview, rebuildReview, explainReview } from "@0xbuff/retention";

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

const prior = [event];
const first = value(rebuildReview(policy, "deck", prior, day));
const appended = [{ ...event, eventId: "review-2", sequence: 1, atMs: day }];
const next = value(advanceReview(policy, "deck", first.identity, prior, appended, day));
const explanation = value(explainReview(next));
console.log(next.concepts[0].stageIndex, explanation.concepts[0].practiceReasons.at(-1).code);
