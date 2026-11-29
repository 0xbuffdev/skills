# API and limits

Use the root export of @0xbuff/preceptor only. Check installed TypeScript declarations for exact shapes.

| Runtime export | Contract |
| --- | --- |
| planInstruction(host, request) | PlanningResult, synchronous |
| runInstruction(host, request, ports?, options?) | Promise of SessionResult |
| projectCommittedSummary(authorization, previous, event, knownEvent?) | SummaryProjectionResult, synchronous |
| POLICY_REVISION | preceptor-policy-v1 |
| SUMMARY_SCHEMA_VERSION | preceptor-summary-v1 |
| SESSION_LIMITS | Frozen ceilings |

## Results

PlanningResult statuses: completed (InstructionPlan), invalid_input (invalid_host_policy/invalid_request), unavailable (model_unavailable).

| SessionResult status | Meaning |
| --- | --- |
| completed | Plan, optional advisory |
| incomplete_context | required_lesson_unavailable, tool_context_incomplete or summary_context_incomplete; plan and optional advisory |
| unavailable | model_unavailable, provider_failure or malformed_response |
| denied | required_lesson_denied |
| invalid_input | invalid_session_input |
| limit_exhausted | Named SessionLimits key or structure |
| cancelled | Host cancellation |
| deadline_exceeded | Local deadline expired |

All session variants carry usage, provenance, toolOutcomes. Only completed and incomplete_context have plan/advisory. Tool outcomes have status completed, incomplete_context, denied, invalid_input or unavailable; reason and mutation receipt may be present. Check status and reason before accessing variant fields. Summary projection returns invalid_input/denied or applied/revoked/duplicate/stale/conflict with projection and optional receipt/conflictingDecisionId.

## Session ceilings

| Limit | Value |
| --- | --- |
| contextBytes | 65536 |
| inputBytes | 16384 |
| lessonBytes | 16384 |
| toolResultBytes | 32768 |
| responseBytes | 16384 |
| outputBytes | 65536 |
| memoryItems | 32 |
| memoryFactBytes | 2048 |
| modelRequests | 8 |
| toolAttempts | 16 |
| retries | 2 |
| elapsedMs | 60000 |

Effective limits are the minimum of library, host options and request. Only nonnegative safe integers; zero can exhaust a budget. UTF-8 JSON envelope accounting includes context and responses, cumulative model output, and the larger of raw and normalized tool results (including retries). Adapter token usage is not an enforced cap.

Structured input: depth 8, 4096 nodes, 32 object keys, 64 array elements; batch maximum 16 tools; identifiers trimmed, nonempty and at most 256 UTF-8 bytes. Validate plain bounded input. Summary read envelopes are bounded to 16 KiB + 64 bytes and narrower context limits.

## Diagnose

- invalid_input: inspect actual installed contracts and reject unknown fields. Fix at source rather than stripping trusted policy checks.
- denied: check mode, grants, consent, classification and adapters; never silently authorize.
- incomplete_context: inspect tool outcomes, provenance and completeness. Do not claim unavailable content was read.
- limit_exhausted: narrow input/context or operation count, not library ceilings.
- cancelled/deadline_exceeded: stop dispatch and reconcile uncertain host effects.
- unavailable: check attribution, response shape and provider availability; preserve explicit failures.

Test with real installed exports and synthetic data before connecting production adapters.
