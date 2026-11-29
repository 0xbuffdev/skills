---
name: assay
description: Build, validate, debug, and integrate technical assessments with @0xbuff/assay. Use when defining versioned criteria, comparing evidence, composing required checks, collecting execution facts, adding human or model advisory reviews, handling protected references, or projecting public assessment results with Assay.
compatibility: Node.js 24+ ESM for @0xbuff/assay@0.0.2.
metadata:
  author: 0xBUFF
  version: "0.1.1"
---

# Assay

Assay compares technical evidence against explicit, versioned criteria and returns reproducible findings. Use it to check results in assessment systems, engineering exercises and other tools.

This skill targets package `0.0.2`, schema `4`, evaluator semantics `v0.0.5`, and policy `composed-required-v1`. Check the project's installed package and lockfile before using these contracts. Do not silently upgrade, downgrade or reinterpret another schema. If Assay is absent and installation is appropriate for the task, use the project's package manager and the verified version (npm: `npm install @0xbuff/assay@0.0.2`). Import from the package root.

## Workflow

1. Identify the technical claim, authorized expected value, observed fact, and intended recipient. Separate required checks from advisory feedback and public criteria from restricted criteria.
2. Select supported criterion kinds and author an explicit composition tree. Put every required criterion in exactly one reachable leaf; omit advisory criteria from it. For detailed parameters, read [criteria and composition](references/criteria.md).
3. Create the definition with `createAssessmentDefinition`. For restricted objective checks, create protected reference records first and use their ID and digest in the expectation. Do not embed secret literals.
4. Collect actual observations in the host. Omit unavailable facts, mark partial captures truncated, and match types, units and execution selectors exactly. Seal them with `createEvidenceBundle`. For external runners, optional ports or reviews, read [observations](references/observations.md).
5. Call `evaluate(definition, evidence, references?)` synchronously. Handle invalid-input envelopes before reading findings. Never equate missing evidence, invalid evidence or pending review with a failed comparison.
6. Keep full results and protected inputs in the trusted host. For an authorized public response, call `projectPublicResult` and check its result. Read [integrity and disclosure](references/integrity.md) before handling secrets, serialization or public endpoints.
7. Run the consuming project's tests using its installed package. Test expected matches, mismatches, unresolved facts and invalid records, plus withholding for restricted criteria. Report which checks actually ran.

## Minimal example

Save as an ESM file such as `assessment.mjs` in the consuming project. The observation is a local fixture, not authenticated execution.

```js
import {
  createAssessmentDefinition,
  createEvidenceBundle,
  evaluate,
} from "@0xbuff/assay";

const definition = createAssessmentDefinition({
  schemaVersion: 4,
  assessmentId: "output-check",
  revision: "rev1",
  policyVersion: "composed-required-v1",
  criteria: [{
    id: "output",
    kind: "exact_text",
    mode: "required",
    visibility: "public",
    parameters: { expected: { type: "literal", value: "ok" } },
  }],
  composition: {
    rootGroupId: "root",
    groups: [{
      id: "root",
      operator: "all",
      children: [{ kind: "criterion", id: "output" }],
    }],
  },
});
if (!definition.ok) throw new Error("Invalid definition");

const evidence = createEvidenceBundle(definition.value, {
  schemaVersion: 4,
  observations: [{
    criterionId: "output",
    evidenceRef: "observation-1",
    kind: "text",
    completeness: "complete",
    value: "ok",
  }],
});
if (!evidence.ok) throw new Error("Invalid evidence");

const result = evaluate(definition.value, evidence.value);
console.log(result.outcome);
```

Run `node assessment.mjs`. The expected output is `pass`. Change the observed value to `"error"` for `fail`, or omit the observation for `inconclusive`.

## Select the correct path

| Task | Use |
| --- | --- |
| Compare expected and observed values | [Criteria and composition](references/criteria.md) |
| Evaluate program output or exit status | [Observations](references/observations.md), [execution example](assets/execution.mjs) |
| Collect missing public facts asynchronously | [Observations](references/observations.md), [port example](assets/collection.mjs) |
| Include human or AI feedback | [Observations](references/observations.md) |
| Compare private expectations or return a public result | [Integrity and disclosure](references/integrity.md), [protected example](assets/protected.mjs) |
| Debug validation, result shapes or limits | [API and validation](references/api.md) |

Copy an example asset into the consuming project before running it so imports resolve against that project's installation. All assets use synthetic data. Do not replace fixtures with live untrusted execution inside an agent process.

## Non-negotiable boundaries

- Assay does not execute submitted programs, sandbox code, connect to an AI provider, authenticate observations, award grades or issue credentials. Keep those responsibilities with the host.
- A digest identifies content, not a trusted publisher, artifact, runner or reviewer. Do not accept caller-selected criteria or forged results as authoritative.
- Objective comparisons use closed typed contracts. Do not invent comparators, callback predicates, score fields or a grading API.
- Qualitative review is advisory and inconclusive; an assertion-only execution claim or manual artifact never establishes a binding pass.
- Never expose restricted values, references, full findings or diagnostics to submitting users. Any restricted criterion, including advisory, makes the projected aggregate `withheld`.
- Do not silently change expectations or reseal an unauthorized revision just to make evaluation pass. Fix malformed input at its source.

Deliver working integration code or a concrete diagnostic, with the expected technical outcomes and a clear distinction between fixture checks and host authentication.
