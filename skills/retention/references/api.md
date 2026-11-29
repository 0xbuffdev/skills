# API and diagnostics

Import from @0xbuff/retention only. All seven public operations are synchronous. Installed type declarations give exact signatures.

| Operation | Successful value |
| --- | --- |
| validatePolicy(policy) | Policy |
| validateEvents(scopeId, events) | Distinct validated ReviewEvent array |
| rebuildReview(policy, scopeId, events, nowMs) | ReviewResult |
| advanceReview(policy, scopeId, identity, prior, appended, nowMs) | ReviewResult |
| evaluateReadiness(policy, scopeId, conceptId, events, nowMs) | CandidateProjection or null |
| scheduleDue(policy, scopeId, review, nowMs, relations?, limit?) | DueRecommendation array |
| explainReview(review) | ReviewExplanation |

Each returns Result<T>: { ok: true, value } or { ok: false, errors }. Diagnostics have code and optional safe field/limit. Do not expose raw data or use codes as user-facing prose.

| Code | Check |
| --- | --- |
| INVALID_EVENT | Closed event shape and fields |
| SCOPE_MISMATCH | Exact authorized scope |
| EVENT_ID_CONFLICT | Different content under one event ID |
| SEQUENCE_CONFLICT | Different IDs with one sequence |
| INVALID_CORRECTION | Lifecycle target, version, chain |
| MISSING_CORRECTION_TARGET | Earlier credit decision absent |
| INVALID_POLICY | Closed policy and ranges |
| POLICY_MISMATCH | Full policy identity compatibility |
| INVALID_RELATION | Relation shape, endpoint, graph |
| INVALID_TIMESTAMP | Clock or checked arithmetic |
| UNSUPPORTED_VERSION | Schema or algorithm version |
| REBUILD_REQUIRED | Prior identity/history or backward clock |
| CALENDAR_PROFILE_MISMATCH | Calendar coverage or resolution |
| RESOURCE_LIMIT_EXCEEDED | Input or derived bound |

## Bounds

| Input | Maximum or range |
| --- | --- |
| Raw event entries | 20000 |
| Distinct events | 10000 |
| Distinct concepts | 1000 |
| Raw relations | 10000 |
| Calendar transitions | 4096 |
| Identifier length | 128 ASCII characters |
| Reason code length | 1 to 256 UTF-16 code units |
| Ordinary aggregate string values | 4000000 UTF-16 code units per applicable operation |
| Intervals | 1 to 64 |
| Interval, retry and maintenance days | 1 to 3650 |
| Support threshold and qualifying successes | 1 to 1000 |
| Hints, ladder and weights | 0 to 1000 |
| Calendar offsets | -1440 to 1440 minutes |
| Unix millisecond instants | -8640000000000000 to 8640000000000000 |

Identifiers start with ASCII alphanumeric, then letters, digits, period, underscore, colon or hyphen. Sequences are nonnegative safe integers. Derived identity encodings have separate bounds. Raw duplicates count toward applicable aggregate budgets.

Validate inert plain data with own enumerable data properties and dense ordinary arrays. Reflection on hostile objects can allocate key lists before traversal bounds take effect; reject proxies/getters and enforce serialized admission limits before materialization. Never treat validation as authentication.

For failure, keep authoritative host records unchanged. Rebuild only from complete authorized history when requested. Test against the actual installed version, not a reimplementation.
