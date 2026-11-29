---
name: preceptor
description: Build, validate, debug, and integrate instructional planning and model-assisted tutoring with @0xbuff/preceptor. Use when selecting teaching strategies, enforcing instructional modes or assessment locks, implementing model or lesson adapters, handling scoped learner memory, or projecting committed academic feedback through Preceptor.
compatibility: Node.js 24+ ESM for @0xbuff/preceptor@0.0.2.
metadata:
  author: 0xBUFF
  version: "0.1.1"
---

# Preceptor

Preceptor selects instructional strategies and coordinates optional model assistance. Its outputs are advisory. The host authenticates the learner, authorizes operations and owns academic decisions.

This skill targets package `0.0.2`, policy `preceptor-policy-v1` and summary schema `preceptor-summary-v1`. Inspect the consuming project's installed version and lockfile first. Do not silently change versions or invent APIs. If Preceptor is absent and installation is appropriate for the task, use the project's package manager and the verified version (npm: `npm install @0xbuff/preceptor@0.0.2`). Import from the package root.

## Workflow

1. Identify the teaching goal, trusted host mode, exact lesson revision (if relevant), and whether the task needs a fixed prompt or generated advice. Keep learner input separate from authority.
2. Construct the host policy from authenticated application state. Grant only operations within the mode ceiling, current consent and actual installed adapters. Start with empty capability lists.
3. Use `planInstruction` for deterministic guidance or `runInstruction` for bounded sessions. For mode and strategy selection, read [policy](references/policy.md).
4. Add only needed ports. Read [sessions](references/sessions.md) before connecting models, lesson retrieval or practice suggestions. Bind adapters to authenticated scope and forward cancellation.
5. If narrative memory or committed host feedback is needed, read [memory](references/memory.md) or [summaries](references/summaries.md) before implementing storage or ingestion. These are separate boundaries, not shared mastery state.
6. Handle every relevant status, inspect usage and provenance, and preserve mutation receipts. Use [API and limits](references/api.md) to diagnose invalid inputs and exhausted budgets.
7. Test the consuming project using the actual installed package. Exercise allowed and denied operations, locked mode with zero adapter calls, malformed inputs, and relevant cancellation or revision conflicts. Report checks actually run and host obligations still unresolved.

## Minimal example

Save as `instruction.mjs` in the consuming project. No model, credentials or network are needed after installation.

```js
import { planInstruction, POLICY_REVISION } from "@0xbuff/preceptor";

const host = {
  policyRevision: POLICY_REVISION,
  sessionId: "example",
  mode: "guided_learning",
  grants: [],
  consent: [],
  installed: [],
};

const result = planInstruction(host, {
  assistance: "plan",
  intent: "question",
});
if (result.status !== "completed" || result.strategy !== "question") {
  throw new Error("Expected a model-free question plan");
}
console.log(result.nextActions[0]?.text);
```

Run `node instruction.mjs`. Expected output: `Predict what happens next and explain the reasoning behind your prediction.` Change the intent to `hint` for a different fixed prompt. Neither prompt claims to have inspected work or lesson content.

## Choose the integration

| Task | Read or run |
| --- | --- |
| Choose mode, strategy and permissions | [Policy](references/policy.md) |
| Generate advice or retrieve a lesson | [Sessions](references/sessions.md), [model fixture](assets/model.mjs) |
| Recall or mutate narrative learner facts | [Memory](references/memory.md), [recall fixture](assets/memory.mjs) |
| Project or read committed feedback | [Summaries](references/summaries.md), [projection fixture](assets/summary.mjs) |
| Diagnose status, exports or limits | [API and limits](references/api.md) |

Copy the complete example assets into the consuming project before running them so imports resolve against its installed package. Fixtures are synthetic, not production providers or authentication implementations.

## Non-negotiable boundaries

- In `assessment_locked`, return only fixed public process guidance; no model, lesson, memory, practice or summary adapter calls. In defense preparation, lesson access is limited to public assessment criteria, and memory mutations are denied.
- Model output requests typed operations; it never supplies authority, storage identity, arbitrary RPC, executable callbacks or provider auto-execution. Unknown and denied attempts consume budget.
- Never fall back to another lesson revision or reveal protected assessment material. Structural validation is not authentication.
- Keep transcripts, narrative facts, official committed decisions and scheduling separate. Do not convert Assay technical findings or model advice into academic credit, admission, grade writes or scheduling commitments.
- Do not automatically retry ambiguous mutations. Host admission, idempotency, consent, deletion, transport limits and remote costs are host responsibilities.
- Missing model or context is explicit, not fabricated success. A fixed prompt is not generated feedback. Do not claim an adapter or skill evaluation passed without evidence.

Deliver code or a concrete diagnostic, with expected results and the distinction between library guarantees and host responsibilities.
