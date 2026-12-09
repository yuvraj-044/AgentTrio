# The Agent Trio — AI Event Planner

## Problem

Planning an event means coordinating many dependent tasks, deadlines, vendors, and expenses. A plan that looks plausible can still omit essentials, place tasks in the wrong order, or exceed the available budget. People planning a one-off event often lack the time or experience to catch these issues.

## Solution

The Agent Trio turns a short event brief into a structured, reviewable plan. Three server-side AI agents work sequentially: Mastermind decomposes the brief, Workhorse turns that decomposition into an actionable schedule and budget, and Devil's Advocate checks the result. If the review finds actionable problems, Workhorse gets one chance to revise the plan. The server validates the final structured result and computes financial totals deterministically before returning it.

## Target users

- Individuals and families planning birthdays, celebrations, and gatherings.
- Community groups and small teams planning meetings or local events.
- First-time planners who need a starting checklist and practical timeline.

The MVP is a planning aid, not a booking service or a guarantee of vendor availability, prices, permits, or safety compliance.

## Features

- Collect event type, date, budget, guest count, and optional preferences.
- Generate prioritized tasks with dependencies, deadlines, and instructions.
- Produce a practical schedule, category budget, and actionable checklist.
- Review for missing work, budget overflow, ordering/date conflicts, and inconsistent assumptions.
- Make at most one correction pass and surface review status and any remaining caveats.
- Keep provider credentials and orchestration on the server; return validated JSON to the UI.

## Expected outcome

The user receives an understandable plan with a deterministic budget summary, dated tasks, review findings, and a clear indication of whether the final review passed. The MVP demonstrates a dependable multi-agent workflow without accounts, persistence, or external booking integrations.
