# Instructional policy

## Select a plan

Call `planInstruction(host, request)` synchronously. Use `POLICY_REVISION` from the package. A HostPolicy contains sessionId, policyRevision, mode, grants, consent and installed capability arrays; optional lesson and signals. The request contains assistance ("plan" or "generate") and optional intent. Inputs are validated as inert data.

| Mode | Default | Other strategies |
| --- | --- | --- |
| guided_learning | explain | question, hint, practice, reflect |
| ungraded_practice | practice | question, hint, reflect |
| retrieval_coaching | retrieve | question, reflect, practice |
| defense_preparation | question | reflect, hint |
| assessment_locked | pause | None |

Recognized intents prepare and process are not strategies; recognized unsupported intents fall back to the mode default. Unknown intent is invalid. Difficulty low/medium/high and progress starting/practicing/reviewing may affect fixed prompts, not authority. The pure planner returns unavailable/model_unavailable for generation except in locked mode.

## Authorize operations

The closed capabilities are lesson.read, practice.suggest, memory.recall, memory.remember and memory.forget. The effective set is the intersection of the mode ceiling, grants, consent and installed names, with lesson classification checks. The session runner also checks actual adapters.

LessonReference has documentRef, revision, visibility ("public" or "restricted") and kind ("lesson" or "assessment_criteria"). Bind the exact reference after host authentication. Defense preparation permits only public assessment criteria and denies remember/forget. Locked mode permits no operations.

Denials are evaluated in order: mode_ceiling, not_granted, no_consent, not_installed, lesson_unavailable, public_criteria_required. Do not respond to a denial by expanding a grant automatically.

Completed plans contain status, policyRevision, mode, strategy, reason, capabilities, denials and nextActions (fixed_prompt text). Selection reasons: mode_default, requested_intent, unsupported_intent, assessment_locked. Invalid input reports invalid_host_policy or invalid_request. Unknown fields, duplicate capabilities, invalid revisions and malformed input are rejected.

Test identical input determinism, empty capability lists, unsupported intent fallback, classification mismatches and the assessment lock before connecting real providers.
