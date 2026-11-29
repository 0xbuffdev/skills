# Policies and practice scheduling

Use `validatePolicy(input)` and check ok. The normalized value is detached and immutable. A policy includes schemaVersion: 1, algorithmVersion: "1", policyId, policyVersion and scheduling; eligibility and priority are optional. Do not rely on a version label to identify content.

## Scheduling fields

| Field | Contract |
| --- | --- |
| intervalsDays | 1 to 64 ordered positive integer day intervals, each at most 3650 |
| retryDays, maintenanceDays | Integers from 1 to 3650 |
| supportAfterMisses | Integer from 1 to 1000 |
| longProbeAction | restart, support or keep |
| dateArithmetic | elapsed_milliseconds or local_calendar_days |

Elapsed days are exactly 86,400,000 milliseconds. For local_calendar_days supply scheduling.calendarProfile with zoneId, rulesVersion, coverageStartMs, coverageEndMs, initialOffsetMinutes and transitions (atMs, offsetMinutes). Coverage ends exclusively; transitions are strictly ordered, within coverage, at most 4096. Offsets are integer minutes between -1440 and 1440. The caller supplies timezone rules; no system timezone lookup. A skipped local time shifts through the gap; repeated local times choose the earliest valid instant. Cover the entire possible target window, including shifted targets. Insufficient coverage fails rather than guessing.

## Practice transitions

Both active practice and credited observations affect practice scheduling. Process effective-time order after replay.

| Observation | Effect |
| --- | --- |
| First pass | Stage 0; schedule first interval from observation |
| Early pass | Increment advisory successes, clear misses and forced support; keep stage and due time |
| Pass at or after due time | Advance stage, or enter review_ready and maintenance at final stage |
| Miss before final stage or final-stage restart | Clear stage, enter learning, schedule retry |
| Final-stage miss with support or keep | Retain stage and state, schedule retry; support forces support recommendation |
| not_observed | Update lastSeenAtMs; preserve due and counters; unobserved becomes learning |

A miss increments consecutive misses. Support activates at the threshold or when forced. A later pass clears misses and forced support. Passing time alone does not create a missed observation.

Recommendation priority: support, transfer (review_ready), delayed_retrieval (last stage), ordinary. Practice readiness is unknown without pass/fail, review_ready in that state, developing otherwise. It is independent of candidate readiness.

Test elapsed boundaries, early and due passes, misses, maintenance and calendar gaps/folds with explicit synthetic timestamps. Rebuild after any policy content change, even if the version label stayed the same.
