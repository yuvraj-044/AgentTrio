# API Contract

## `POST /api/plan`

Content type: `application/json`. Request and response types are defined by shared TypeScript types and Zod schemas. Unknown request fields are rejected. Dates are date-only strings in `YYYY-MM-DD` form; amounts are major currency units with at most two decimal places.

### Request

```json
{
  "eventType": "Birthday dinner",
  "eventDate": "2027-06-12",
  "budget": 2500,
  "guestCount": 35,
  "currency": "USD",
  "description": "Outdoor dinner for family",
  "preferences": ["Vegetarian options", "Accessible venue"]
}
```

Required: `eventType`, `eventDate`, `budget`, `guestCount`. Optional: `currency`, `description`, `preferences`. Rules and bounds are in `REQUIREMENTS.md`. Currency defaults to `USD`.

### Success response (`200`)

```json
{
  "plan": {
    "schedule": [
      {
        "taskId": "venue",
        "title": "Confirm venue",
        "date": "2027-05-01",
        "time": null,
        "description": "Compare suitable locations and confirm capacity."
      }
    ],
    "budgetCategories": [
      { "name": "Venue", "amount": 800, "notes": "Allow for setup access." }
    ],
    "budgetSummary": {
      "currency": "USD",
      "budget": 2500,
      "allocated": 800,
      "remaining": 1700
    },
    "checklist": ["Confirm venue capacity and accessibility"]
  },
  "taskBreakdown": {
    "tasks": [
      {
        "id": "venue",
        "title": "Find and confirm a venue",
        "description": "Choose a location that accommodates the group.",
        "priority": "high",
        "dueDate": "2027-05-01",
        "dependsOn": [],
        "instructions": "Check capacity, accessibility, and setup access."
      }
    ]
  },
  "review": { "passed": true, "findings": [] },
  "correctionAttempted": false
}
```

Schedule `taskId` may be `null` for a schedule item that is not mapped to a breakdown task. `time` is a 24-hour `HH:mm` string or `null`. The server constructs `budgetSummary`; agents do not supply it. If the second review fails, `review.passed` is false and the plan is returned only if final schema and hard business checks pass.

### Error response

```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "Please correct the highlighted fields.",
    "requestId": "opaque-id",
    "issues": [{ "path": "guestCount", "message": "Must be an integer from 1 to 100000." }]
  }
}
```

Codes/status: `400 INVALID_REQUEST`, `503 CONFIGURATION_ERROR`, `502 PLANNING_FAILED`, `504 PLANNING_TIMEOUT`, `500 INTERNAL_ERROR`. `issues` is optional and used for input validation. No error includes provider secrets, raw provider output, prompts, or stack traces.

## Agent schemas and limits

All objects are strict (no undeclared properties), strings are trimmed and nonempty unless otherwise stated, arrays have at least one entry except where explicitly allowed, and dates are real `YYYY-MM-DD` calendar dates.

- **TaskBreakdown:** `tasks` 1–40. Task fields: `id` 1–40 chars matching `[a-zA-Z0-9_-]+`; `title` 1–120; `description` 1–500; `priority` enum `high|medium|low`; `dueDate` date; `dependsOn` 0–20 task IDs; `instructions` 1–500. IDs unique; dependencies must exist, differ from self, and be acyclic.
- **PlanDraft:** `schedule` 1–60 entries with `taskId` known ID or `null`, `title` 1–120, `date` date, `time` `HH:mm` or `null`, `description` 1–500. `budgetCategories` 1–30 entries with unique `name` 1–80, `amount` finite/nonnegative/at most two decimals, optional `notes` up to 300 chars. `checklist` 1–60 strings of 1–240 chars. The draft excludes `budgetSummary`.
- **Review:** `passed` boolean; `findings` 0–30 entries with `severity` enum `critical|major|minor`, `category` enum `missing_task|budget|schedule|date|consistency|other`, `message` 1–500 chars, and `suggestion` 1–500 chars. No critical/major finding may coexist with `passed: true`.
- **PlanResponse:** `plan` (validated draft plus server-built `budgetSummary`), `taskBreakdown`, `review`, and `correctionAttempted` boolean. `budgetSummary` contains `currency`, `budget`, `allocated`, `remaining`; values are computed server-side in cents.

Hard checks also require task/schedule dates not to exceed event date, schedule references to exist, budget allocation not to exceed request budget, and dependency order to be coherent. These checks are applied after generation and before response.
