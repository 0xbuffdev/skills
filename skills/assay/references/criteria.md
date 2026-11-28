# Criteria and composition

## Author a definition

A draft has `schemaVersion: 4`, `assessmentId`, `revision`, `policyVersion: "composed-required-v1"`, `criteria`, and `composition`. Do not supply `revisionDigest` to the creator. Use stable identifiers, not `latest`. Each criterion has `id`, `kind`, `mode: "required" | "advisory"`, `visibility: "public" | "restricted"`, and `parameters`.

For objective criteria, `parameters.expected` is either `{ type: "literal", value }` or `{ type: "reference", referenceId, referenceDigest }`. Restricted objective criteria require the latter. See the protected example linked from the skill.

| Criterion kind | Observation kind | Parameters besides expected |
| --- | --- | --- |
| exact_text | text | none |
| normalized_text | text | normalization |
| number_with_tolerance | number | tolerance: absolute and relative; optional unit |
| number_range | number | optional unit; expected is a range |
| set_equivalence | set | itemType, order, duplicates |
| boolean_equality | boolean | none |
| json_equality | json | none |
| observed_execution | execution | assertions: array of id/referenceId objects; no expected |
| manual_evidence | manual | review: required; no expected |
| qualitative_review | qualitative_review | reviewPolicyId, reviewPolicyVersion; advisory only; no expected |

The last three kinds remain inconclusive. Use selected objective execution facts for actual comparisons instead of asserted verdicts.

## Comparison rules

- Exact text compares UTF-16 code units. Normalized text requires all five fields and applies them in order: lineEndings (preserve/lf), case (sensitive/fold), unicode (none/NFC/NFKC), whitespace (preserve/collapse), trim (none/both). Fold uses ECMAScript lowercase, not full Unicode case folding.
- Numeric tolerance uses the inclusive bound max(absolute, relative times abs(expected)). Both tolerances are finite and nonnegative. Values are finite JS numbers. Unit presence and identifier must match exactly; no conversion or coercion. An overflowing relative bound produces NUMERIC_OVERFLOW. Ranges require finite min/max and both minInclusive/maxInclusive flags; equal endpoints require both inclusive.
- Set observations use `items` and `itemType`; expected literal is an array. Item type is string, number or boolean. `order: "ignore" | "preserve"` and `duplicates: "ignore" | "respect"` select membership, multiset counts, sequence of first occurrences, or exact sequence respectively. Do not coerce scalars.
- Boolean equality is strict. JSON equality ignores object-key order but preserves array order and exact strings/keys. Negative zero equals zero. False, null, zero and empty text can be real observed values.

Example parameter fragments:

```ts
// number_with_tolerance
parameters: {
  expected: { type: "literal", value: 100 },
  tolerance: { absolute: 2, relative: 0.05 },
  unit: "mV",
}

// number_range
parameters: {
  expected: { type: "literal", value: {
    min: 98, max: 102, minInclusive: true, maxInclusive: true,
  } },
  unit: "mV",
}

// set_equivalence
parameters: {
  expected: { type: "literal", value: ["read", "write"] },
  itemType: "string",
  order: "ignore",
  duplicates: "ignore",
}
```

## Compose required criteria

For a required status check and one of two accepted output formats:

```ts
composition: {
  rootGroupId: "root",
  groups: [
    { id: "root", operator: "all", children: [
      { kind: "criterion", id: "status" },
      { kind: "group", id: "format" },
    ] },
    { id: "format", operator: "any", children: [
      { kind: "criterion", id: "json-result" },
      { kind: "criterion", id: "text-result" },
    ] },
  ],
}
```

Declare all three required criteria. Group IDs and criterion IDs must be unique, all groups reachable, no cycles or shared subtrees, every required leaf exactly once. Advisory criteria are never leaves. At least one required criterion is necessary.

Read each row from left to right; first applicable condition wins:

| Group | First | Next | Next | Otherwise |
| --- | --- | --- | --- | --- |
| all | any fail: fail | any error: evaluation_error | any inconclusive: inconclusive | pass |
| any | any pass: pass | any error: evaluation_error | any inconclusive: inconclusive | fail |

Every criterion is compared in authored order regardless of a decisive sibling. Invalid records reject the entire evaluation before comparisons. Advisory findings and warnings never determine the aggregate.

## Test the policy

Use explicit synthetic values. Test inclusive endpoints, nonmatching units, missing/truncated facts, each allowed alternative and all alternatives failing. Check all findings as well as the aggregate. Do not implement a second aggregation algorithm in the host.
