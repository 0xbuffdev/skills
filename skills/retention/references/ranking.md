# Due ranking

Call `scheduleDue(policy, scopeId, review, nowMs, relations?, limit?)` with a successful rebuild/advance value and the exact matching policy, scope and evaluated clock. Rebuild for a new clock or changed policy. Concept IDs must be unique. Ranking does not replay or authenticate history.

Only concepts due at or before nowMs are selected. Supply all four integer priority weights (0 to 1000) or omit priority for zero weights.

| Feature | Value |
| --- | --- |
| overdue | Whole elapsed days overdue, capped at 3650 |
| support | 1 if needsSupport, otherwise 0 |
| relation | Distinct related due concepts, capped at 1000 |
| stage | Stage index plus one, or 0 before a stage |

Score is the sum of features multiplied by weights. Sort descending score, ascending dueAtMs, then ascending ASCII concept ID. Each recommendation contains conceptId, dueAtMs, recommendationKind, score, features and fixed numeric reasons in feature order. Optional limit is 0 to 1000 and applies after ranking; zero still validates inputs.

Relations have kind prerequisite or confusable, fromConceptId and toConceptId. Prerequisite points from prerequisite to dependent; count outgoing due dependents. Confusable counts in both directions. Duplicate edges, reversed confusable pairs and overlapping relation kinds cannot double-count a neighbor. All endpoints must exist in the review, even non-due concepts. Reject self-relations and directed prerequisite cycles; confusable cycles are valid. At most 10,000 raw relations.

Relations only affect ranking. They do not block review, change eligibility or change the schedule. Validate compatible recommendation and support states. Any malformed or incompatible input fails without a partial queue. Keep host delivery, authorization and stale-generation checks outside the library.
