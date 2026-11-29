import { POLICY_REVISION, runInstruction } from "@0xbuff/preceptor";

const host = {
  policyRevision: POLICY_REVISION,
  sessionId: "example",
  mode: "guided_learning",
  grants: [],
  consent: [],
  installed: [],
};
const model = {
  provider: "example",
  model: "fixture",
  generate: async () => ({
    kind: "final",
    attribution: { provider: "example", model: "fixture" },
    text: "Explain the principle in your own words, then compare it with an example.",
  }),
};

const result = await runInstruction(
  host,
  { assistance: "generate", text: "Help me study" },
  { model },
);
if (result.status !== "completed" || result.usage.modelRequests !== 1 || !result.advisory)
  throw new Error("Expected an attributed advisory result");
console.log(result.status);
