# Architecture

## System overview

```text
Browser (Next.js UI)
  | POST /api/plan (JSON)
  v
Next.js route handler (server only)
  | validate request with Zod
  | Mastermind: Gemini -> validated task breakdown
  | Workhorse: Groq -> validated draft plan
  | Devil's Advocate: Gemini -> validated review
  | if rejected: Workhorse revision -> Devil's Advocate final review (one retry)
  | validate final plan + deterministic budget/date/dependency checks
  v
Browser renders validated plan and review
```

No browser-to-provider calls occur. No database or authentication is present; request data exists only for the duration of planning and in the browser's current page state.

## Components

- **Presentation:** App Router page and reusable React components collect input, submit it, and render progress/errors/results. Tailwind styles the interface.
- **API boundary:** `POST /api/plan` parses JSON and validates it with the shared Zod request schema before orchestration.
- **Orchestrator:** A server-only TypeScript service invokes agents in order, passes only necessary context, caps the correction cycle at one, and applies timeouts/error mapping.
- **Provider adapters:** Gemini uses `@google/genai`; Groq uses the official Groq OpenAI-compatible API. Provider-specific structured-output configuration is used where supported, then returned text is parsed as JSON and validated locally regardless.
- **Schemas and checks:** Shared Zod schemas define agent and API contracts. Deterministic functions validate dependency/date/budget consistency and compute totals.

## Data flow

1. The browser submits the form as `PlanRequest` JSON. It does not send API keys.
2. The route validates shape and limits, then returns `400 INVALID_REQUEST` on invalid input without calling an agent.
3. Mastermind receives the validated request and emits `TaskBreakdown` JSON. Invalid or failed provider output aborts planning with a safe error.
4. Workhorse receives the request and breakdown and emits `PlanDraft` JSON. The server validates and checks budget/date/dependency rules before review.
5. Devil's Advocate receives the request, breakdown, and draft, then emits `Review` JSON.
6. On `passed: false`, Workhorse receives the draft plus review findings and emits one revised draft; Devil's Advocate reviews it once more. On initial pass, this loop is skipped.
7. The final draft is revalidated; the server computes budget totals from category amounts and returns `PlanResponse`. If the second review still fails, return the corrected plan with `passed: false` and findings, provided structural and deterministic checks pass. If those checks fail, return a safe planning error instead.
8. The browser renders the response and handles errors without exposing provider details.

## Trust and boundaries

All model output is untrusted input. Parse JSON, apply Zod schemas, and run cross-field checks before passing output to another agent or the client. Treat user descriptions/preferences as data, not instructions that override agent roles. Keep prompts and keys server-side. Provider output must not be rendered as HTML. Log only request IDs, phase, duration, and safe error codes; do not log keys or full personal event descriptions by default.
