# Events, lifecycle and replay

## Event contract

All events have schemaVersion: 1, kind, scopeId, eventId, sequence and atMs. Except scope deletion, each also has conceptId. Use durable nonnegative safe integer sequences, unique IDs and bounded integer Unix milliseconds.

| kind | Additional fields |
| --- | --- |
| practice_observation | sessionId, outcome (pass/fail/not_observed); optional fresh, hints, ladder |
| eligible_credited_retrieval | sessionId, outcome (pass/fail), fresh, hints, ladder, eligibilityPolicyVersion, creditDecisionId, decisionVersion: 1 |
| credited_decision_correction | supersedesDecisionId, replacementDecisionId, decisionVersion, replacement (credited evidence fields), reasonCode |
| credited_decision_revocation | supersedesDecisionId, reasonCode |
| review_event_deletion | targetEventId |
| review_scope_deletion | throughSequence |

Correction replacement contains sessionId, outcome, fresh, hints, ladder and eligibilityPolicyVersion; no event envelope. Corrections require exact successor versions (at least 2). Controls have no outer session or outcome. Scope deletion cutoff is inclusive and strictly below its own sequence.

`validateEvents(scopeId, events)` checks shapes and identity conflicts, normalizes negative zero, collapses identical canonical duplicates, freezes copied data. Different payloads with one event ID or different IDs with one sequence fail. It does not resolve chains, apply deletion or establish chronological ordering.

## Reconcile and rebuild

Call `rebuildReview(policy, scopeId, events, nowMs)`. Retention validates all input, sorts by durable sequence, reconciles controls and replays survivors by effective time, root sequence and ASCII event ID.

- Corrections replace evidence, decision ID and version at the original effective time and sequence. A revocation removes the active observation. Reused decision IDs, forks, missing earlier targets, wrong versions and cross-concept targets fail.
- Deletion of a root, correction or revocation suppresses its whole credited chain. Scope deletion uses the highest cutoff and root sequence. Unknown event targets remain tombstones; known cross-concept targets or deletion controls cannot be deleted by event deletion. Deletion does not bypass chain integrity checks.
- Future observations are validated but excluded until effective time; future credit corrections and revocations are invalid. Deletion controls apply regardless of timestamps.

Result identity has schemaVersion, algorithmVersion, scopeId, policyIdentity, evaluatedAtMs and watermark. The watermark is canonical JSON of all distinct validated events in sequence order, including suppressed and future events and tombstones. Protect it as raw history. It does not authenticate evidence or prove completeness.

The result includes appliedEventIds in replay order, controlEventIds in sequence order, lifecycleReasons and concepts sorted by ASCII ID. Each concept has practice fields and optional candidate. A concept named in history with no surviving observations has an unobserved practice projection; empty history has no concepts.

## Advance and explain

`advanceReview(policy, scopeId, identity, prior, appended, nowMs)` verifies the prior identity against complete prior events, then validates and replays the combined history from scratch. Late effective observations and exact duplicates are allowed. Changed policy, incomplete prefix, backward clock or incompatible identity requires explicit rebuild. Raw duplicate entries count toward limits, including across both arrays. Never invent a prior identity or discard suppressed/future events.

`explainReview(review)` validates the result envelope and returns fixed lifecycle and per-concept practice/candidate reasons with bounded numeric values. It does not rerun history, interpret raw correction prose or authenticate a projection.

Persist complete history outside the library; apply projections only after checking current host generation. Reconcile control events and invalidate stale delivery. Suppression is not physical deletion.
