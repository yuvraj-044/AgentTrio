# Requirements

## Functional requirements

1. The planner accepts an event type, event date, total budget, guest count, and optional description/preferences.
2. The server validates input before making provider calls.
3. The server runs Mastermind (Gemini), Workhorse (Groq), and Devil's Advocate (Gemini) sequentially.
4. Mastermind returns a structured task breakdown with dependencies, priorities, and planning instructions.
5. Workhorse returns a structured schedule, budget allocation, and actionable checklist.
6. Devil's Advocate returns a structured review covering missing tasks, budget issues, scheduling/date conflicts, and inconsistencies.
7. If the review rejects the draft, Workhorse receives the draft and review and may revise once. Devil's Advocate reviews that revision once. There is no further retry.
8. Financial totals are calculated in JavaScript from validated category amounts. The AI is not trusted to calculate or certify totals.
9. The API returns a final result only after Zod validation and deterministic business-rule checks. A reviewed plan may be returned with `passed: false` after the one retry, with its findings clearly shown.
10. The UI displays validation/API errors, loading progress, the plan, computed budget totals, and review findings.

## Non-functional requirements

- Next.js App Router and TypeScript, with Tailwind CSS for styling.
- Gemini integration through `@google/genai`; Groq integration through the official Groq OpenAI-compatible API using its documented chat completions interface.
- Zod schemas validate user input and every agent response.
- Provider keys are server-only; no key is embedded in client bundles or returned in API responses.
- Calls are sequential, bounded by request/provider timeouts, and limited to one correction pass.
- No database, authentication, or unnecessary framework in the MVP.
- Errors are actionable but do not reveal secrets, raw provider credentials, or stack traces to clients.
- Interface is responsive, keyboard usable, and communicates progress and failure accessibly.

## User inputs

| Field | Type | Rule |
| --- | --- | --- |
| `eventType` | string | Required; trimmed; 2–80 characters. |
| `eventDate` | string | Required; strict `YYYY-MM-DD`, a real calendar date, and not earlier than today's date in the server's configured event-planning timezone (UTC for MVP). |
| `budget` | number | Required; finite, greater than 0, and no more than 1,000,000,000 in the chosen currency's major units; at most two decimal places. |
| `guestCount` | integer | Required; 1–100,000. |
| `currency` | string | Optional; ISO 4217 three-letter code, defaults to `USD`. Display only; no currency conversion. |
| `description` | string | Optional; trimmed; maximum 2,000 characters. |
| `preferences` | string array | Optional; up to 20 items, each trimmed and at most 200 characters. |

## Outputs

- A plan containing task breakdown, dated schedule, budget categories, checklist, and computed budget summary.
- Review result (`passed`, findings, and whether a correction was attempted).
- Each task has a stable identifier, title, description, priority, due date, dependencies, and status/action guidance.
- Amounts use the selected currency. Sum and remaining budget are server-calculated from category amounts.

## Business validation

- All task dates are valid ISO calendar dates and no later than the event date; the event date itself is valid.
- Dependencies reference known task IDs, do not reference the same task, and form no cycle.
- Budget categories have unique names and nonnegative amounts with at most two decimal places. Their sum must not exceed the input budget. Remaining budget is `budget - sum`; never trust a model-provided total.
- Checklist entries are nonempty and actionable. Agent output must satisfy bounded collection/string sizes defined in `API.md`.
- Agent schemas validate structure; business checks validate cross-field consistency. Any final failure prevents the plan from being returned as successful.
