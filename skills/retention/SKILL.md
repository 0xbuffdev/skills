---
name: retention
description: Build, validate, debug, and integrate learning review schedules with @0xbuff/retention. Use when implementing spaced retrieval, due review queues, review policies, practice observations, credited evidence, history replay, corrections or deletions, candidate readiness, or deterministic review ranking in learning applications.
compatibility: Node.js 24+ ESM or an ES2022-compatible browser build for @0xbuff/retention@0.0.2.
metadata:
  author: 0xBUFF
  version: "0.1.0"
---

# Retention

Retention calculates when concepts are due for review, when learners need support and which due reviews to prioritize. It also evaluates advisory candidate readiness from independently admitted credited evidence. Your application owns records, authorization, evidence admission and official decisions.

This skill targets package `0.0.2`, schema `1` and algorithm version `"1"`. Inspect the installed package and lockfile. Do not silently upgrade, downgrade or assume another version has identical contracts. If absent and installation is appropriate, use the project's package manager (npm: `npm install @0xbuff/retention@0.0.2`). Import from the package root.

## Workflow

1. Identify the authenticated scope, concept IDs, complete relevant event history, explicit clock in Unix milliseconds and review policy. Keep ordinary practice separate from credited evidence.
2. Choose the intervals, retry, maintenance and support rules. Validate the policy with `validatePolicy`; read [scheduling and policies](references/policies.md) for calendar arithmetic and transitions.
3. Construct inert events with unique durable IDs and sequences. Use `validateEvents` for structural and identity checks. Read [events and replay](references/replay.md) before implementing corrections, revocations, deletion or incremental updates.
4. Call `rebuildReview(policy, scopeId, events, nowMs)` with complete history. Check `ok` before using the value. Use `advanceReview` only with the exact prior identity and complete prior history; rebuild explicitly when that identity is incompatible.
5. Use `scheduleDue` with the same policy, scope, result and clock. Read [ranking](references/ranking.md) before adding weights or relations. Use `explainReview` for structured reason codes.
6. If advisory readiness is needed, configure eligibility and independently admit credited evidence in the host. Read [readiness](references/readiness.md). Never convert practice results or model advice into credited evidence automatically.
7. Test actual installed exports with synthetic histories. Check first and early reviews, due transitions, invalid events, correction or deletion, stale identities, ranking ties and practice/credit separation as applicable. Report only checks actually run.

## Minimal example

Save as `review.mjs` in the consuming project. This fixture uses a practice pass at Unix time zero and an illustrative one-day first interval.

```js
import { rebuildReview, scheduleDue } from "@0xbuff/retention";

const day = 86_400_000;
const policy = {
  schemaVersion: 1,
  algorithmVersion: "1",
  policyId: "deck",
  policyVersion: "v1",
  scheduling: {
    intervalsDays: [1, 3, 7],
    retryDays: 1,
    maintenanceDays: 30,
    supportAfterMisses: 2,
    longProbeAction: "restart",
    dateArithmetic: "elapsed_milliseconds",
  },
};

const event = {
  schemaVersion: 1,
  kind: "practice_observation",
  scopeId: "deck",
  conceptId: "binary-search",
  eventId: "review-1",
  sequence: 0,
  atMs: 0,
  sessionId: "session-1",
  outcome: "pass",
};

function value(result) {
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.value;
}

const review = value(rebuildReview(policy, "deck", [event], day));
const due = value(scheduleDue(policy, "deck", review, day));
console.log(due[0].conceptId, due[0].dueAtMs, due[0].recommendationKind);
```

Run `node review.mjs`. Expected output: `binary-search 86400000 ordinary`. Before the due instant the queue is empty. The example requires no database, external service or eligibility policy.

## Choose the integration

| Task | Read or run |
| --- | --- |
| Configure intervals, support or local calendar rules | [Policies and scheduling](references/policies.md), [early review fixture](assets/scheduling.mjs) |
| Validate events, reconcile corrections or advance a schedule | [Events and replay](references/replay.md), [advance fixture](assets/replay.mjs) |
| Assess candidate readiness | [Readiness](references/readiness.md), [credited evidence fixture](assets/readiness.mjs) |
| Rank due concepts | [Ranking](references/ranking.md), [weighted queue fixture](assets/priority.mjs) |
| Inspect return types, limits or errors | [API and diagnostics](references/api.md) |

Copy complete assets into the consuming project before running so imports resolve against its package. They contain synthetic data, not evidence of authenticated credit.

## Boundaries

- Retention does not authenticate events, own a database, deliver notifications, issue credit or certify mastery. The host authorizes each scope, admits evidence and rejects stale generations.
- A practice pass can affect scheduling but never candidate eligibility. A credited tag alone cannot prove evidence was admitted. Preserve independent host decisions.
- Always pass the explicit clock and complete relevant history. Never substitute a partial history, silently change policy identity or treat a watermark as proof of authenticity.
- A replay watermark contains event data. Do not log or disclose raw histories or watermarks. Deletion controls suppress replay; the host remains responsible for physical erasure and backups.
- Enforce transport size and shape limits before materializing untrusted data. Closed validation is not a sandbox for hostile JavaScript objects.
- A failed result has no partial authoritative projection. Keep host records unchanged and surface safe diagnostics.

Deliver integration code or a concrete diagnostic, with expected results, verification evidence and remaining host responsibilities.
