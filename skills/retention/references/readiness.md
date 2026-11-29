# Candidate readiness

Use candidate readiness only when the host has independently admitted credited evidence. Neither a practice pass, a model verdict, an assessment technical result nor a watermark establishes official credit.

## Configure eligibility

Supply all fields on policy.eligibility:

| Field | Contract |
| --- | --- |
| eligibilityPolicyVersion | Bounded ASCII identifier |
| minSuccesses | 1 to 1000 |
| minSessions | 1 to minSuccesses |
| minSpanMs | Nonnegative safe integer milliseconds |
| requireFresh | Boolean |
| maxHints, minLadder | 0 to 1000 |
| onFailure, onNonqualifying | reset or ignore |

A surviving credited pass qualifies if its policy version matches and it meets freshness (if required), hint and ladder thresholds. A matching-version fail uses onFailure. A version mismatch or nonqualifying pass uses onNonqualifying. A practice observation never enters this classification. Reset clears successes, distinct sessions and first/last qualifying timestamps.

## Evaluate

Call `evaluateReadiness(policy, scopeId, conceptId, events, nowMs)` with complete relevant scope history. Check ok. Without eligibility, the successful value is null after validation and reconciliation; rebuild omits candidate. With eligibility, no active credited observations means unknown, unmet thresholds mean developing, all thresholds met means candidate_ready.

CandidateProjection includes readiness, qualifyingSuccesses, distinctSessions, firstQualifyingAtMs, lastQualifyingAtMs, qualifyingSpanMs and reasons. Span measures first to last qualifying success, not the current clock. Waiting cannot make a learner eligible.

Corrections replace evidence at original effective time; revocations/deletions may reduce a previously ready result. Rebuild with all controls. Treat candidate_ready as advisory only; the host owns admission, decisions and authorization.

Test ordinary practice with identical metadata, different credited sessions, waiting without another success, threshold failures, version mismatch and correction/revocation/deletion.
