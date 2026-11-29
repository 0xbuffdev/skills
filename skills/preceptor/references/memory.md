# Scoped narrative memory

Keep narrative facts (struggle, preference, observation) separate from official decisions, transcripts and schedules. Memory is optional. Bind SessionPorts.memory to a single authenticated learner and consent epoch. Install, grant and consent to each operation individually.

## Read and propose

MemoryPort methods are optional async functions:

- recall(query, signal): query has optional topic and required limit and maxFactBytes. Distinguish this adapter query from the model's recall arguments, where limit is optional. Return kind facts, facts array and completeness complete/truncated, or kind unavailable with reason denied, unavailable or transient.
- remember(proposal, invocation, signal): proposal action create or update, kind and text; update includes factId and expectedRevision.
- forget(request, invocation, signal): request contains factId and expectedRevision.

A MemoryFact contains factId, kind, text, actor (learner/model), positive revision and sourceRef. Return active facts only and bound serialized fact sizes. A create is not an upsert. Updates/forget target only eligible model-owned revisions delivered to the model in the current run. Learner edits take precedence.

MemoryInvocation provides sessionId, attempt, maxFactBytes: correlation and budget, not durable identity. Host assigns actor, durable operation ID, lineage and consent epoch. Atomically verify scope, current consent, revision and idempotency before committing. Return kind applied with operationId, factId and revision, or kind declined with reason conflict, denied, revoked, suppressed or unavailable.

Identical authorized replay returns its existing receipt. Conflicting payloads cannot reuse an identity. Newer revisions and applied mutations remove superseded facts from subsequent context; usage is not refunded.

## Lifecycle and reconciliation

Use MemoryLifecyclePort separately: authenticated exportPage and deleteFact are never installed as session adapters or model-callable. Host manages physical erasure, backups, retention and consent. After deletion or revocation cancel sessions, suppress stale callbacks/replay and retain only minimal opaque suppression markers, not deleted prose.

An applied receipt remains visible if later generation fails; cancellation, oversized or malformed responses may leave a remote outcome unknown. Reconcile with the original authorized identity, never replay as a new mutation.

Test cross-scope denial, learner-owned facts, stale revisions, idempotent replay, revocation, deletion and late callbacks in the actual host. A fixture is not evidence of durable storage isolation.
