# Integrity and disclosure

## Keep the host authoritative

Authorize the exact definition, expected values, artifact and evidence origin independently of Assay. Run untrusted submissions only in host-controlled isolation. A valid digest can be computed for fabricated data. Do not accept a caller's hash, claimed run reference or projected result as attestation.

## Seal protected references

Create each record with `createReferenceRecord({ schemaVersion: 4, referenceId, kind, value, ... })`. Kinds are text, number, range, set, boolean and json. Number/range can carry unit; sets require itemType. Check ok. Use the sealed record's referenceId and referenceDigest in the criterion's reference expectation. Create the definition after the records; build a bundle with schemaVersion, definition (assessmentId, revision, revisionDigest) and references. Pass that bundle as the third argument to evaluate. See the protected example in assets.

Unknown, duplicate, substituted, wrong-kind, wrong-unit or mismatched-lineage reference material returns invalid_reference, even for unobserved or advisory checks. Missing reference records are permitted and produce an inconclusive comparison when needed. Keep all reference material privileged. Never treat a digest of a low-entropy secret as encryption.

## Verify stored records

Use `verifyAssessmentDefinition(definition)`, `verifyReferenceBundle(definition, references)`, and `verifyEvidenceBundle(definition, evidence)`. Structural parsers alone do not establish content integrity. The creator methods derive digest fields; never hand-assign them. Create a new revision when authored definition content changes; preserve historical records.

Canonical profile: compact JSON with keys sorted by ECMAScript UTF-16 code-unit order, authored array order, no implicit normalization, absent optional fields omitted, negative zero serialized as zero. Exclude only the record's own top-level digest. SHA-256 input is UTF-8 domain + LF + canonical JSON, no trailing LF. Domains assay:definition:v4, assay:reference:v4, assay:evidence:v4. Prefix lowercase hex with sha256:. Prefer the exported helpers over reimplementing the hash profile.

## Return public results

Call `projectPublicResult(definition, result)` only on an authorized definition and a complete technical result produced in your trusted host. It checks definition integrity, exact result correspondence, finding order, supported reasons, aggregate and warnings. It has no evidence input, so cannot authenticate a forged but consistent result.

Success is `{ ok: true, value }`; value has schemaVersion, outcome, and findings containing only criterionId, outcome, reason. If any criterion is restricted, including advisory, aggregate is always withheld; restricted findings are absent. No evidence refs, digests, raw reasons, warnings, private values or diagnostic paths. Invalid inputs produce only `{ ok: false, reasonCode: "PUBLIC_PROJECTION_REJECTED" }`.

Authenticate the recipient and authorize the assessment independently. Keep definitions, full evidence, references and technical results out of public responses, untrusted runner environments, user-visible logs and model prompts. Do not disclose hidden outcomes through timing, repeated submissions or secondary feedback. If even existence of restricted criteria must stay private, use a fixed host response envelope.

## Serialized input

Cap transport bytes before buffering, reject invalid UTF-8, and call decodeSerializedRecord on the primitive JSON string before structural validation or verification. Do not JSON.parse first: duplicate keys would be lost. Reject adversarial live Proxy objects; reflection can invoke traps. Treat capture text and review feedback as inert data and escape when displaying it.

Test tampered digests, incorrect reference lineage, duplicate serialized keys, a restricted advisory criterion and forged aggregates. A local fixture does not validate the host's authentication or isolation.
