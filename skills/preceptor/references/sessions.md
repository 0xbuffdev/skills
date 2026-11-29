# Sessions and ports

## Model integration

Call `await runInstruction(host, request, ports, options)`. SessionRequest contains assistance, text, optional intent, history and limits. SessionOptions contains optional limits, requiredLesson, summary authorization and signal. Supply plain data, not proxies. History is complete alternating learner/assistant pairs.

A ModelPort declares provider and model strings plus async generate(input, signal). The input contains policy (revision, mode, strategy, fixed next actions), context (learner text, history, toolResults, optional committedSummary), tools (descriptors) and remaining limits (`remaining`). Keep trusted policy distinct from all retrieved or generated text. Map provider outputs into the closed ModelResponse contract and keep credentials inside the adapter.

Every response includes attribution matching the port's provider/model. Optional usage has inputTokens/outputTokens; these are informational.

| kind | Payload |
| --- | --- |
| final | Nonempty text |
| tools | requests: typed ToolRequest array |
| unavailable | reason: transient or unavailable |

## Operations

Each tool request has callId, operation and arguments. Use unique IDs per run. The dispatcher validates and executes sequentially.

| operation | arguments |
| --- | --- |
| lesson.read | {} |
| practice.suggest | topic, objective |
| memory.recall | optional topic, limit |
| memory.remember | kind, text; optional paired factId, expectedRevision |
| memory.forget | factId, expectedRevision |

The model receives descriptors only. Disable automatic tool execution in provider integrations. No custom operations or identity selectors.

Lesson adapter signature: (reference, maxBytes, signal) => Promise of LessonResponse. Return kind excerpt with matching documentRef/revision, text, bytes (actual UTF-8 count), completeness complete/truncated; or kind unavailable with reason not_found, denied, unavailable or transient. Reauthorize the exact reference; no fallback. Set requiredLesson in options when complete lesson material is mandatory: unavailable or truncated source stops generation. Required denial is a distinct denied result.

Practice adapter receives ({topic, objective}, signal) and returns kind suggestions with suggestions array, or kind unavailable (denied, unavailable, transient). Advice is not scheduling.

## Budget and failures

All attempts count, including invalid and duplicate calls. A valid call ID is reserved even when its envelope is rejected. Only explicit transient model responses and idempotent lesson reads may retry within shared limits. Never automatically retry practice or memory mutations.

Use the supplied AbortSignal on I/O and host transport/time/cost limits. One monotonic deadline bounds local waiting, even on noncooperative promises. Late results are discarded; synchronous code is not preempted. Reconcile uncertain remote effects separately.

Check status before plan/advisory access. Optional tool failures can produce incomplete_context even with advisory text. Completed tool outcomes survive later failure. Model-free plans and locked assessments do not call ports. Missing model returns unavailable/model_unavailable, not synthetic generated text.
