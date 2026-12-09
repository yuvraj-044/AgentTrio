# Testing

## Approach

Test shared Zod schemas and deterministic business-check functions without provider calls. Test the route/orchestrator with mocked Gemini and Groq adapters so sequencing, retry count, and error mapping are deterministic. Keep any live-provider smoke check manual and optional; never require real keys in CI. No database fixtures are needed.

## Required cases

| Case | Setup | Expected result |
| --- | --- | --- |
| Missing keys | Omit either required provider key. | `503 CONFIGURATION_ERROR`; no partial agent run; no key appears in response. |
| Malformed request JSON | Send invalid JSON or wrong content type. | `400 INVALID_REQUEST`; provider adapters are not called. |
| Invalid request fields | Missing required field, invalid date, past date, zero/negative budget, over-precision amount, fractional guest count, or out-of-range value. | `400` with safe field issues; no provider calls. |
| Malformed Mastermind output | Provider returns invalid JSON, extra prose, or schema-invalid task data. | Planning fails safely; Workhorse is not called. |
| Malformed Workhorse output | Invalid JSON/schema or invalid dependency reference. | Planning fails or enters the one correction path only for deterministic draft findings; no malformed plan is returned. |
| Malformed reviewer output | Invalid review JSON or a major finding paired with `passed: true`. | Planning fails safely; no unreviewed success response. |
| Budget overflow | Draft categories sum above budget. | A budget finding is offered to the one correction pass; if still over budget, no successful plan response is returned. |
| Valid budget arithmetic | Categories sum within budget, including decimal amounts. | `allocated` and `remaining` are computed exactly in integer cents; totals reconcile to input budget. |
| Date conflict | Task or schedule date is invalid/after event date, or schedule violates prerequisite ordering. | Finding/correction attempt where possible; invalid final draft is rejected. |
| Dependency conflict | Unknown, self, or cyclic dependency. | Schema/business validation rejects it; no invalid plan reaches the client. |
| Provider failure | Gemini/Groq timeout, rate limit, or unavailable response. | Safe `502`/`504`; no secret or provider body leaked; no unbounded retries. |
| Initial review passes | All agents return valid data and review passes. | Exactly three sequential agent calls; `200`, `correctionAttempted: false`. |
| One correction succeeds | First review fails; revised plan passes second review. | Exactly five sequential calls; `200`, `correctionAttempted: true`, final review passes. |
| Review still fails after retry | Second review fails but final plan meets hard checks. | Exactly five calls; `200` with `review.passed: false` and findings. |
| Retry cap | First review fails and revision/review also has issues. | No sixth call; never starts another correction loop. |
| Successful UI flow | Valid response. | Loading state ends; schedule, checklist, deterministic totals and review status render accessibly. |

## Release gate

Before deployment, verify the production build and type-check, run automated schema/orchestration/UI tests, and confirm a mocked successful plan plus a failed-review-after-retry path. The MVP must not be considered ready if any unvalidated agent output can reach the browser.
