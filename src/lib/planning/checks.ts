import { formatCurrency, fromCents, toCents } from "./money";
import type {
  BudgetCategory,
  BudgetSummary,
  Finding,
  PlanDraft,
  PlanRequest,
  ScheduleItem,
  TaskBreakdown,
} from "./schemas";

/** Computes the server-authoritative budget summary using integer cents. */
export function computeBudgetSummary(
  categories: ReadonlyArray<Pick<BudgetCategory, "amount">>,
  budget: number,
  currency: string,
): BudgetSummary {
  const budgetCents = toCents(budget);
  const allocatedCents = categories.reduce((sum, item) => sum + toCents(item.amount), 0);
  const remainingCents = budgetCents - allocatedCents;

  return {
    currency,
    budget: fromCents(budgetCents),
    allocated: fromCents(allocatedCents),
    remaining: fromCents(remainingCents),
  };
}

/** Validates Mastermind's task breakdown against request dates and prerequisite ordering. */
export function validateTaskBreakdownForRequest(
  breakdown: TaskBreakdown,
  request: PlanRequest,
): Finding[] {
  const findings: Finding[] = [];
  const taskMap = new Map(breakdown.tasks.map((t) => [t.id, t]));

  for (const task of breakdown.tasks) {
    if (task.dueDate > request.eventDate) {
      findings.push({
        severity: "critical",
        category: "date",
        message: `Task "${task.title}" (${task.id}) has due date ${task.dueDate}, which is after the event date ${request.eventDate}.`,
        suggestion: `Move task "${task.id}" dueDate to ${request.eventDate} or earlier.`,
      });
    }

    for (const depId of task.dependsOn) {
      const prerequisite = taskMap.get(depId);
      if (prerequisite && prerequisite.dueDate > task.dueDate) {
        findings.push({
          severity: "critical",
          category: "date",
          message: `Task "${task.id}" (${task.dueDate}) depends on "${depId}" (${prerequisite.dueDate}), which is due later.`,
          suggestion: `Set "${depId}" dueDate on or before ${task.dueDate}.`,
        });
      }
    }
  }

  return findings;
}

function compareScheduleMoment(a: Pick<ScheduleItem, "date" | "time">, b: Pick<ScheduleItem, "date" | "time">): number {
  if (a.date !== b.date) {
    return a.date < b.date ? -1 : 1;
  }
  if (a.time && b.time && a.time !== b.time) {
    return a.time < b.time ? -1 : 1;
  }
  return 0;
}

export interface DraftValidationResult {
  valid: boolean;
  findings: Finding[];
  budgetSummary: BudgetSummary;
}

/**
 * Validates Workhorse's draft against deterministic budget, date, task-reference,
 * and prerequisite-ordering constraints.
 */
export function validatePlanDraftForRequest(
  draft: PlanDraft,
  breakdown: TaskBreakdown,
  request: PlanRequest,
): DraftValidationResult {
  const findings: Finding[] = [];
  const taskMap = new Map(breakdown.tasks.map((t) => [t.id, t]));

  // 1. Validate schedule dates and taskId references
  const scheduleByTaskId = new Map<string, ScheduleItem[]>();
  for (const item of draft.schedule) {
    if (item.date > request.eventDate) {
      findings.push({
        severity: "critical",
        category: "date",
        message: `Schedule item "${item.title}" is dated ${item.date}, after the event date ${request.eventDate}.`,
        suggestion: `Reschedule "${item.title}" to ${request.eventDate} or earlier.`,
      });
    }

    if (item.taskId !== null) {
      if (!taskMap.has(item.taskId)) {
        findings.push({
          severity: "critical",
          category: "schedule",
          message: `Schedule item "${item.title}" references unknown taskId "${item.taskId}".`,
          suggestion: `Use a valid taskId from Mastermind's breakdown or set taskId to null.`,
        });
      } else {
        const list = scheduleByTaskId.get(item.taskId) ?? [];
        list.push(item);
        scheduleByTaskId.set(item.taskId, list);
      }
    }
  }

  // 2. Validate prerequisite ordering among scheduled tasks
  for (const task of breakdown.tasks) {
    const dependentEntries = scheduleByTaskId.get(task.id);
    if (!dependentEntries || dependentEntries.length === 0) {
      continue;
    }

    for (const depId of task.dependsOn) {
      const prereqEntries = scheduleByTaskId.get(depId);
      if (!prereqEntries || prereqEntries.length === 0) {
        continue;
      }

      const earliestPrereq = prereqEntries.reduce((earliest, cur) =>
        compareScheduleMoment(cur, earliest) < 0 ? cur : earliest,
      );
      const earliestDependent = dependentEntries.reduce((earliest, cur) =>
        compareScheduleMoment(cur, earliest) < 0 ? cur : earliest,
      );

      if (compareScheduleMoment(earliestPrereq, earliestDependent) > 0) {
        findings.push({
          severity: "critical",
          category: "schedule",
          message: `Schedule places "${task.id}" (${earliestDependent.date}${earliestDependent.time ? ` ${earliestDependent.time}` : ""}) before its prerequisite "${depId}" (${earliestPrereq.date}${earliestPrereq.time ? ` ${earliestPrereq.time}` : ""}).`,
          suggestion: `Schedule "${depId}" on or before "${task.id}".`,
        });
      }
    }
  }

  // 3. Validate budget cap using integer cents
  const budgetSummary = computeBudgetSummary(draft.budgetCategories, request.budget, request.currency);
  if (toCents(budgetSummary.allocated) > toCents(request.budget)) {
    findings.push({
      severity: "critical",
      category: "budget",
      message: `Allocated budget (${formatCurrency(budgetSummary.allocated, request.currency)}) exceeds total budget (${formatCurrency(budgetSummary.budget, request.currency)}).`,
      suggestion: `Reduce budget category amounts so their total is at most ${formatCurrency(budgetSummary.budget, request.currency)}.`,
    });
  }

  return {
    valid: findings.length === 0,
    findings,
    budgetSummary,
  };
}
