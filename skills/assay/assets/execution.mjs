import { createAssessmentDefinition, createEvidenceBundle, evaluate } from "@0xbuff/assay";

const created = createAssessmentDefinition({
  schemaVersion: 4,
  assessmentId: "command-output",
  revision: "rev1",
  policyVersion: "composed-required-v1",
  criteria: [{
    id: "output",
    kind: "exact_text",
    executionFact: "stdout",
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
if (!created.ok) throw new Error("Invalid definition");

const prepared = createEvidenceBundle(created.value, {
  schemaVersion: 4,
  observations: [{
    criterionId: "output",
    evidenceRef: "stdout-1",
    kind: "text",
    executionFact: "stdout",
    completeness: "complete",
    value: "ok",
    origin: {
      kind: "independent",
      sourceRef: "fixture",
      runRef: "run-1",
      termination: "exited",
    },
  }],
});
if (!prepared.ok) throw new Error("Invalid evidence");

const result = evaluate(created.value, prepared.value);
if (result.outcome !== "pass") throw new Error("Expected pass");
console.log(result.outcome);
