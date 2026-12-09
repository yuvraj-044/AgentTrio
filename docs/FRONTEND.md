# Frontend

## Page

The MVP has one responsive App Router page at `/`. It contains the event brief form and, after submission, the generated plan in the same view. There are no account, history, or settings pages.

## Layout and reusable components

- **App layout:** shared page shell, title, short explanation, and responsive content width.
- **EventForm:** event type, date, budget, currency, guest count, optional description, and repeatable preference inputs. Required fields are visibly marked.
- **SubmitButton / PlanningStatus:** disable duplicate submissions and announce the active phase (decomposing, drafting, reviewing, correcting, finalizing) without implying phase detail from server internals if unavailable.
- **PlanResult:** displays review status and unresolved findings before plan details.
- **ScheduleList:** date-ordered schedule with task title, timing, and description.
- **BudgetBreakdown:** category allocations, server-computed total, remaining amount, currency, and clear budget cap.
- **Checklist:** actionable checklist entries in an accessible list.
- **ErrorMessage:** safe, human-readable validation and service errors with a retry action where appropriate.

Use small components in the page/component tree; no state-management framework is needed. Tailwind CSS supplies responsive styling and visible focus states.

## Interaction behavior

1. Client-side checks provide quick feedback, but server validation is authoritative.
2. On submit, trim optional text, create the `PlanRequest`, show loading state, and POST JSON to `/api/plan`.
3. Prevent double submission. Do not call Gemini or Groq from the browser.
4. On `200`, render the plan and review. A response with `review.passed: false` is a completed result with visible unresolved issues, not a success badge.
5. On `400`, map field errors to inputs. On provider/timeout/server errors, show a concise message and allow explicit resubmission.
6. Preserve the user's entered form values when a request fails. Avoid silently resubmitting because provider calls may be costly.
7. Format amounts with `Intl.NumberFormat` using response currency. Dates should be rendered consistently from ISO date-only values without accidental timezone shifts.

## Accessibility

Associate labels and help text with fields, use native input types where appropriate, ensure keyboard operation and focus visibility, and announce status/error updates through live regions. Do not communicate review status by color alone.
