import {
  collectObservations,
  createAssessmentDefinition,
  createEvidenceBundle,
  evaluate,
} from "@0xbuff/assay";

const created = createAssessmentDefinition({
  schemaVersion: 4,
  assessmentId: "public-demo",
  revision: "rev1",
  policyVersion: "composed-required-v1",
  composition: {
    rootGroupId: "root",
    groups: [{ id: "root", operator: "all", children: [{ kind: "criterion", id: "stdout" }] }],
  },
  criteria: [
    {
      id: "stdout",
      kind: "exact_text",
      mode: "required",
      visibility: "public",
      parameters: { expected: { type: "literal", value: "ok" } },
    },
  ],
});
if (!created.ok) throw new Error("Invalid authored definition");
const definition = created.value;

const prepared = createEvidenceBundle(definition, {
  schemaVersion: 4,
  observations: [],
});
if (!prepared.ok) throw new Error("Invalid evidence");
const startingEvidence = prepared.value;

const mockPort = {
  async observe(request) {
    // request lists only public IDs, expected fact kinds and resource limits.
    return {
      schemaVersion: 4,
      definition: request.definition,
      provenance: {
        adapterId: "fixture",
        adapterVersion: "v1",
        runRef: "local-run",
        toolchainId: "node",
        toolchainVersion: "v24",
        capturedStdoutBytes: 2,
        capturedStderrBytes: 0,
        stdoutTruncated: false,
        stderrTruncated: false,
      },
      observations: [
        {
          criterionId: "stdout",
          evidenceRef: "stdout1",
          kind: "text",
          completeness: "complete",
          value: "ok",
        },
      ],
    };
  },
};

const collected = await collectObservations(definition, startingEvidence, mockPort);

if (!collected.ok) throw new Error("Collection failed");
const result = evaluate(definition, collected.evidence);
if (result.outcome !== "pass") throw new Error("Expected pass");
console.log(result.outcome);
