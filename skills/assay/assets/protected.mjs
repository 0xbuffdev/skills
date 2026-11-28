import {
  createReferenceRecord,
  createAssessmentDefinition,
  createEvidenceBundle,
  evaluate,
  projectPublicResult,
} from "@0xbuff/assay";

const reference = createReferenceRecord({
  schemaVersion: 4,
  referenceId: "expected-output",
  kind: "text",
  value: "ok",
});
if (!reference.ok) throw new Error("Invalid reference");

const created = createAssessmentDefinition({
  schemaVersion: 4,
  assessmentId: "protected-check",
  revision: "rev1",
  policyVersion: "composed-required-v1",
  criteria: [{
    id: "output",
    kind: "exact_text",
    mode: "required",
    visibility: "restricted",
    parameters: {
      expected: {
        type: "reference",
        referenceId: reference.value.referenceId,
        referenceDigest: reference.value.referenceDigest,
      },
    },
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

const definition = created.value;
const references = {
  schemaVersion: 4,
  definition: {
    assessmentId: definition.assessmentId,
    revision: definition.revision,
    revisionDigest: definition.revisionDigest,
  },
  references: [reference.value],
};

const prepared = createEvidenceBundle(definition, {
  schemaVersion: 4,
  observations: [{
    criterionId: "output",
    evidenceRef: "capture-1",
    kind: "text",
    completeness: "complete",
    value: "ok",
  }],
});
if (!prepared.ok) throw new Error("Invalid evidence");

const result = evaluate(definition, prepared.value, references);
const projected = projectPublicResult(definition, result);
if (result.outcome !== "pass" || !projected.ok ||
    projected.value.outcome !== "withheld") {
  throw new Error("Unexpected outcome");
}
console.log(result.outcome, projected.value.outcome);
