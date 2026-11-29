# API and validation

All public imports come from @0xbuff/assay. Schema 4, package 0.0.2, evaluator v0.0.5 and composed-required-v1 are separate identities.

| Function or constant | Purpose |
| --- | --- |
| ASSAY_SCHEMA_VERSION, ASSAY_EVALUATOR_VERSION, CONTRACT_LIMITS | Supported identities and bounds |
| createAssessmentDefinition(draft), computeDefinitionDigest(draft), verifyAssessmentDefinition(definition) | Definition creation, digest and verification |
| createReferenceRecord(draft), verifyReferenceBundle(definition, bundle) | Reference creation and verification |
| createEvidenceBundle(definition, draft), verifyEvidenceBundle(definition, evidence) | Evidence creation and verification |
| parseAssessmentDefinitionDraft, parseAssessmentDefinition, parseEvidenceBundle, parseObservationPortReport, parseEvaluationResult | Structural parsing of one input |
| decodeSerializedRecord(text) | Bounded JSON object decoder; rejects duplicate keys |
| inspectEvidenceCoverage(definition, evidence) | Missing/incomplete required leaves, not aggregate or digest verification |
| evaluate(definition, evidence, references?) | Synchronous technical evaluation |
| collectObservations(definition, evidence, port, options?) | Asynchronous acquisition |
| projectPublicResult(definition, result) | Restricted public projection |

Creators, verification and structural parsers return ValidationResult: ok true with value or ok false with domain and diagnostics (path/code). Decoder failures have diagnostics without domain. Successful collection exposes evidence and receipt, not value. Use discriminated unions rather than unchecked casts. Never import from internal package subpaths.

## Result handling

Evaluate returns a complete result for pass/fail/inconclusive/evaluation_error with schemaVersion, definition, evidenceDigest, optional artifactDigest, outcome, policyVersion, findings, evaluator and warnings. Each finding has criterionId, outcome, reasonCode, evidenceRefs, evaluatorId and evaluatorVersion.

invalid_definition, invalid_reference and invalid_evidence are separate failures with outcome and diagnostics only, not findings. Definition is verified first, then the supplied reference bundle, then evidence.

| Finding outcome | Reasons |
| --- | --- |
| pass | MATCH |
| fail | VALUE_MISMATCH |
| inconclusive | REFERENCE_UNAVAILABLE, EVIDENCE_MISSING, EVIDENCE_TRUNCATED, ASSERTION_INCOMPLETE, EXECUTION_UNVERIFIED, EXECUTION_INCOMPLETE, ARTIFACT_MISSING, REVIEW_REQUIRED |
| error | COMPARATOR_ERROR, NUMERIC_OVERFLOW |

ADVISORY_UNRESOLVED is the only warning; it never changes the aggregate. Public reasons are match, mismatch, missing_evidence, incomplete_evidence, review_needed, unavailable and evaluation_error. Restricted aggregate withholding is not a technical verdict.

## Limits

Read CONTRACT_LIMITS from the installed package. For this release:

| Limit | Value |
| --- | ---: |
| maxDepth | 12 |
| maxNodes | 4096 |
| maxInputBytes, maxSerializedBytes | 262144 each |
| maxCombinedSerializedBytes | 786432 |
| maxStringLength | 16384 |
| maxIdentifierLength | 96 |
| maxObjectKeys | 32 |
| maxArrayLength | 128 |
| maxCriteria, maxGroups, maxGroupChildren | 64 each |
| maxGroupDepth | 8 |
| maxCompositionEdges | 127 |
| maxReviewFeedbackBytes, maxReviewFeedbackLength | 4096 each |
| maxReviewCitations | 8 |
| maxObservations, maxSetItems | 128 each |
| maxEvidenceRefs, maxDiagnostics | 32 each |
| maxCapturedBytes | 65536 |

Closed contracts reject extra fields, unsafe keys, custom prototypes, getters, functions, cycles, sparse arrays and nonfinite values. Snapshot byte budgets count strings/keys, serialized budgets count transport bytes. Bounds are not process isolation or concurrency limits.

## Debug by failure

- Invalid definition: check schema, required tree, unique IDs, supported parameters, restricted literals, revision digest. Use creator for newly authorized drafts; verify stored sealed definitions.
- Invalid evidence: inspect safe diagnostic path/code in private logs, match exact lineage, observation kind, unit, execution selector and origin, then verify evidenceDigest.
- Invalid reference: verify matching lineage, kind, ID, digest and unit/item type. Missing reference is not invalid by itself.
- Inconclusive: inspect required leaf reasons and composition; coverage is not aggregate. Do not replace missing facts with placeholders.
- Evaluation error: inspect comparator/overflow reasons; do not coerce to fail.
- Projection rejected: check exact authorized definition and unmodified complete result. Never retry by stripping restricted criteria.
- Collection failed: check request/report correspondence, provider logs privately and cancellation. Do not assume a receipt authenticates execution.

Run the actual package against positive and negative synthetic fixtures. Inspect installed type declarations for details not covered here. Do not claim verification without running it.
