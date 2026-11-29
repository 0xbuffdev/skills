# Committed summaries

Use only minimal feedback from an already committed host decision. The library does not authenticate credit or turn raw assessment findings into an official record.

## Project in the trusted host

Call projectCommittedSummary(authorization, previous, event, knownEvent?) synchronously inside the authenticated ingestion path. SummaryAuthorization binds scopeRef, decisionId, sourceRef, courseRef, outcomeRef, sourcePolicyRevision and consent. CommittedSummaryEvent repeats lineage and policy, includes schemaVersion: SUMMARY_SCHEMA_VERSION, committed: true, eventId, positive revision, disposition (credited/not_credited/revoked), optional feedback and supersedesRevision.

Corrections/revocations are full snapshots with an explicit earlier superseded revision. Revocations contain no feedback. Feedback is bounded to 2,048 UTF-8 bytes; event envelope 8 KiB, stored projection 16 KiB.

Load previous projection and scope-wide event receipt atomically. Pass undefined for knownEvent only when the ID is unused.

| Result | Action |
| --- | --- |
| invalid_input / denied | Do not persist new projection |
| applied / revoked | Persist projection and new receipt atomically |
| duplicate / stale | Retain current projection |
| conflict | Withhold conflicting projection; if conflictingDecisionId present, withhold that other decision in the same transaction |

Persist any returned new receipt atomically, never overwrite an existing receipt. Resolve conflicts only with independently authorized newer full snapshots referencing the withheld revision or later. Preserve revision and event markers. Digests identify content, not authenticity or erasure.

## Read during generation

options.summary is host-only SummaryReadAuthorization (authorization plus expected revision). ports.summary is a scoped async SummaryReadPort(authorization, maxBytes, signal). Return kind projection with matching projection or kind unavailable with reason denied/unavailable. Reauthorize each read; do not expose ingestion to the model. One bounded snapshot is read; only active matching summaries reach model context. Scope keys and receipts are excluded.

Summary context statuses: available, denied, unavailable, revoked, conflict, stale, malformed. Requested unavailable or withheld context yields incomplete_context. Provenance records summaryStatus and, when delivered, decisionId/sourceRef/revision/sourcePolicyRevision; not feedback or private scope. Planning and locked mode never read summaries.

Cancel affected runs and invalidate caches on consent or scope changes. Screen feedback for protected content and never expose hidden rubrics or permit official record writes. Test stale/duplicate revisions, conflicting event IDs, revocation and exact read authorization.
