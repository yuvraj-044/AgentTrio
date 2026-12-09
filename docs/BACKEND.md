# Backend

## Route

Implement one App Router route: `POST /api/plan` (`app/api/plan/route.ts`). The route accepts and returns JSON as specified in `API.md`. No streaming, persistence, authentication, or additional routes are required in the MVP.

## Provider integrations

- **Gemini:** use `@google/genai` from server-only modules with `GEMINI_API_KEY`. Use a configurable model ID through `GEMINI_MODEL` and request JSON/structured output when supported. Validate the returned content locally.
- **Groq:** call the official Groq API from a server-only adapter with `GROQ_API_KEY`, configurable `GROQ_MODEL`, and JSON/structured output mode supported by the chosen endpoint. Do not expose the key or make calls from client components.
- Keep adapter interfaces small: agent-specific input in, raw provider text/structured payload out; shared parsing and Zod validation follow. Pin/install current compatible package versions during implementation and follow their official SDK/API contract.

## Orchestration

1. Parse JSON; reject invalid content type/body, malformed JSON, or request schema errors with `400`.
2. Confirm required provider configuration exists before beginning calls. If missing, return `503 CONFIGURATION_ERROR` without starting partial orchestration.
3. Run Mastermind, validate its response, then Workhorse, validate the draft and deterministic constraints, then Devil's Advocate, validate the review.
4. If review fails, give the draft and findings to Workhorse once, validate the revision, then ask Devil's Advocate once more.
5. Calculate category sum and remaining amount in JavaScript using integer cents (convert validated two-decimal amounts to cents), not model totals. Recheck the final budget cap, dates, dependencies, and schema.
6. Return `200` with final plan and review, including `correctionAttempted`. A second review can fail while the plan remains structurally valid; return that plan with findings clearly represented.

## Error handling

- Invalid request: `400 INVALID_REQUEST` with field-level issues.
- Missing configuration: `503 CONFIGURATION_ERROR`.
- Provider unavailable, rate limited, timed out, or malformed/invalid agent output: `502 PLANNING_FAILED` (or `504` for an overall timeout where appropriate), with a safe message and request ID.
- Unexpected internal error: `500 INTERNAL_ERROR`, generic client message.
- Never return raw provider bodies, prompts, stack traces, or secrets. Log safe phase/error code and request ID. Use bounded per-provider and overall timeouts; do not add an unbounded automatic retry. The one correction pass is the only planned repeat call.
- If a draft violates deterministic checks, convert check failures into actionable review findings for the correction pass when possible. If the final draft still violates hard constraints, do not return it as a valid plan; return `502 PLANNING_FAILED`.
