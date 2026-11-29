# Observations, execution and review

## Evidence

Call `createEvidenceBundle(definition, { schemaVersion: 4, observations, artifactDigest? })` (omit the optional property when absent). The creator supplies definition lineage and evidenceDigest. Each observation has criterionId, unique evidenceRef, completeness (complete/truncated), kind, and its value fields. Match the criterion's kind. Text, number, boolean and JSON use value; number can have unit; set uses items and itemType. Execution assertions use runRef and assertions with assertionId/state (confirmed/refuted/unknown). Manual observations use artifactRefs.

Omit a missing observation. Do not substitute null or zero for an unavailable value; both can be legitimate observed values. Truncated observations are not passes. An artifact-scoped bundle requires origins on each observation; artifact origins bind the exact digest, independent origins omit the digest. Unscoped observations cannot claim artifact scope. Do not mutate sealed records. Correct and reseal using authorized data.

## Selected execution facts

Declare the same executionFact on criterion and observation. Use only these combinations.

| Selector | Criterion | Observation |
| --- | --- | --- |
| stdout / stderr | exact_text, normalized_text | text |
| exit_status | number_with_tolerance, number_range | number |
| boolean_property | boolean_equality | boolean |
| structured_stdout / structured_stderr | json_equality | json |

Exit status is a signed safe integer with no unit; boolean property identity is its criterion ID. Structured output is JSON supplied by the host, not parsed automatically. Selected observations require an origin with kind, sourceRef, runRef and termination (exited/timeout/crash), plus artifactDigest for artifact origin.

Use the execution example in assets. A timeout or crash is inconclusive (EXECUTION_INCOMPLETE); truncation takes precedence (EVIDENCE_TRUNCATED). Complete facts for the same source/run and selected stream or exit status must agree. Conflicting termination or known truncation contradicting a complete claim invalidates evidence. Stream truncation is tracked independently; exit status is not stream-derived. Unknown stream attribution is conservative. Never synthesize facts from absent output. Assertion-only observed_execution is inconclusive even if confirmed.

## Optional observation port

`await collectObservations(definition, evidence, port, { signal })` calls a host-supplied `observe(request, signal?)` only for missing eligible public objective or execution facts. It is not a runner, reference resolver or model client. Use the collection example in assets for a full mock report.

Request: schemaVersion, definition lineage, optional artifactDigest, criteria (criterionId, kind and applicable unit/itemType/executionFact/assertionIds), limits.maxCapturedBytes. It excludes expected values, protected IDs and restricted criteria.

Report: schemaVersion, matching definition and artifact scope, observations, provenance, and top-level termination if selected facts are returned. Provenance has adapterId, adapterVersion, runRef, toolchainId, toolchainVersion, capturedStdoutBytes, capturedStderrBytes, stdoutTruncated, stderrTruncated. Total captured bytes <= 65536. Report observations must not supply their own origins. Return only requested criteria; no duplicate evidence refs. An empty report is valid. Existing observations remain unchanged. The collector validates claims, attaches origins, handles truncation and seals combined evidence. A nonempty unscoped bundle cannot acquire artifact scope.

Success returns `{ ok: true, evidence, receipt }`; receipt null means no call was needed. Invalid definition/evidence returns diagnostics. Provider error or cancellation returns outcome evaluation_error with reasonCode OBSERVATION_PORT_ERROR or OBSERVATION_CANCELLED. Check ok before evaluating. No default timeout or retry. Cancellation does not prove a subprocess stopped; the host owns actual process termination.

## Human or model review

Use a qualitative_review criterion with mode advisory, visibility, and parameters reviewPolicyId/reviewPolicyVersion; leave it outside composition. A complete observation needs kind qualitative_review, criterionId, evidenceRef, completeness, artifact origin (kind artifact, matching artifactDigest, sourceRef), matching policy IDs, reviewer, uncertainty, feedback and citations. Do not supply runRef, termination or provenance on this review origin.

Reviewer alternatives:

```ts
{ kind: "human", reviewerId: "reviewer-1", reviewerVersion: "v1" }
{ kind: "model", providerId: "provider", modelId: "model",
  modelVersion: "v1", promptId: "review", promptVersion: "v1" }
```

Uncertainty is low/medium/high/unknown. Feedback is nonempty, at most 4096 UTF-8 bytes and 4096 UTF-16 code units. Citations are 1–8 distinct objects with artifactRef, nonnegative safe integer startByte/endByte and startByte < endByte. Verify against the actual artifact in the host. Version identifiers cannot be latest.

The host calls and verifies the human or AI service itself; the collector never requests or accepts qualitative review. Feedback, citations and attribution stay in private evidence. A complete review is REVIEW_REQUIRED, not a pass; a truncated review is EVIDENCE_TRUNCATED; absence is EVIDENCE_MISSING. Manual evidence also remains unresolved pending an authorized decision outside Assay. Never encode a model verdict as a binding objective fact to bypass this rule.
