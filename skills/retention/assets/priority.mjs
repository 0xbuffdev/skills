import { rebuildReview, scheduleDue } from "@0xbuff/retention";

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

const weighted = { ...policy, priority: { overdue: 2, support: 0, relation: 5, stage: 0 } };
const other = { ...event, conceptId: "sorting", eventId: "other", sequence: 1 };
const review = value(rebuildReview(weighted, "deck", [event, other], day));
const due = value(scheduleDue(weighted, "deck", review, day, [
  { kind: "prerequisite", fromConceptId: "binary-search", toConceptId: "sorting" },
]));
console.log(due.map(item => item.conceptId + ":" + item.score).join(" "));
