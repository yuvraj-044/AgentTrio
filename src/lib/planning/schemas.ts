import { z } from "zod";
import { getTodayUtcDateString, isValidIsoCalendarDate, isValidTime24h } from "./dates";
import { hasAtMostTwoDecimals } from "./money";

const TASK_ID_RE = /^[a-zA-Z0-9_-]+$/;

const isoCalendarDateSchema = z
  .string()
  .trim()
  .refine(isValidIsoCalendarDate, {
    message: "Must be a valid calendar date in YYYY-MM-DD format.",
  });

const currencyAmountSchema = z
  .number({ error: "Must be a valid number." })
  .finite("Must be a finite number.")
  .refine(hasAtMostTwoDecimals, {
    message: "Must have at most two decimal places.",
  });

export const PlanRequestSchema = z.strictObject({
  eventType: z
    .string({ error: "Event type is required." })
    .trim()
    .min(2, "Event type must be at least 2 characters.")
    .max(80, "Event type must be at most 80 characters."),
  eventDate: isoCalendarDateSchema.refine(
    (value) => value >= getTodayUtcDateString(),
    { message: "Event date cannot be earlier than today (UTC)." },
  ),
  budget: currencyAmountSchema
    .gt(0, "Budget must be greater than 0.")
    .max(1_000_000_000, "Budget cannot exceed 1,000,000,000."),
  guestCount: z
    .number({ error: "Guest count is required." })
    .int("Guest count must be a whole number.")
    .min(1, "Guest count must be at least 1.")
    .max(100_000, "Guest count cannot exceed 100,000."),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Currency must be a 3-letter ISO 4217 code.")
    .optional()
    .default("USD"),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be at most 2,000 characters.")
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  preferences: z
    .array(
      z
        .string()
        .trim()
        .min(1, "Preferences cannot be blank.")
        .max(200, "Each preference must be at most 200 characters."),
    )
    .max(20, "You can add at most 20 preferences.")
    .optional()
    .transform((items) => (items && items.length > 0 ? items : undefined)),
});

export type PlanRequest = z.infer<typeof PlanRequestSchema>;
export type PlanRequestInput = z.input<typeof PlanRequestSchema>;

export const TaskPrioritySchema = z.enum(["high", "medium", "low"]);

export const TaskSchema = z.strictObject({
  id: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .regex(TASK_ID_RE, "Task ID must match [a-zA-Z0-9_-]+."),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(500),
  priority: TaskPrioritySchema,
  dueDate: isoCalendarDateSchema,
  dependsOn: z
    .array(z.string().trim().min(1).max(40).regex(TASK_ID_RE))
    .max(20),
  instructions: z.string().trim().min(1).max(500),
});

export type TaskItem = z.infer<typeof TaskSchema>;

/** Detects any cycle in a list of tasks with `id` and `dependsOn`. Returns true if cyclic. */
export function hasDependencyCycle(tasks: ReadonlyArray<Pick<TaskItem, "id" | "dependsOn">>): boolean {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const state = new Map<string, 0 | 1 | 2>(); // 0 = unvisited, 1 = visiting, 2 = visited

  function visit(id: string): boolean {
    const currentState = state.get(id) ?? 0;
    if (currentState === 1) {
      return true;
    }
    if (currentState === 2) {
      return false;
    }

    state.set(id, 1);
    const task = byId.get(id);
    if (task) {
      for (const depId of task.dependsOn) {
        if (visit(depId)) {
          return true;
        }
      }
    }
    state.set(id, 2);
    return false;
  }

  for (const task of tasks) {
    if (visit(task.id)) {
      return true;
    }
  }
  return false;
}

export const TaskBreakdownSchema = z
  .strictObject({
    tasks: z.array(TaskSchema).min(1).max(40),
  })
  .superRefine((data, ctx) => {
    const seen = new Set<string>();
    for (let i = 0; i < data.tasks.length; i += 1) {
      const task = data.tasks[i];
      if (seen.has(task.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["tasks", i, "id"],
          message: `Duplicate task ID: ${task.id}`,
        });
      }
      seen.add(task.id);
    }

    for (let i = 0; i < data.tasks.length; i += 1) {
      const task = data.tasks[i];
      for (let j = 0; j < task.dependsOn.length; j += 1) {
        const depId = task.dependsOn[j];
        if (depId === task.id) {
          ctx.addIssue({
            code: "custom",
            path: ["tasks", i, "dependsOn", j],
            message: `Task ${task.id} cannot depend on itself.`,
          });
        } else if (!seen.has(depId)) {
          ctx.addIssue({
            code: "custom",
            path: ["tasks", i, "dependsOn", j],
            message: `Unknown dependency task ID: ${depId}`,
          });
        }
      }
    }

    if (hasDependencyCycle(data.tasks)) {
      ctx.addIssue({
        code: "custom",
        path: ["tasks"],
        message: "Task dependencies cannot contain a cycle.",
      });
    }
  });

export type TaskBreakdown = z.infer<typeof TaskBreakdownSchema>;

export const ScheduleItemSchema = z.strictObject({
  taskId: z.string().trim().min(1).max(40).regex(TASK_ID_RE).nullable(),
  title: z.string().trim().min(1).max(120),
  date: isoCalendarDateSchema,
  time: z
    .string()
    .trim()
    .refine(isValidTime24h, { message: "Time must be in 24-hour HH:mm format." })
    .nullable(),
  description: z.string().trim().min(1).max(500),
});

export type ScheduleItem = z.infer<typeof ScheduleItemSchema>;

export const BudgetCategorySchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  amount: currencyAmountSchema.min(0, "Budget category amount cannot be negative."),
  notes: z.string().trim().min(1).max(300).optional(),
});

export type BudgetCategory = z.infer<typeof BudgetCategorySchema>;

export const PlanDraftSchema = z
  .strictObject({
    schedule: z.array(ScheduleItemSchema).min(1).max(60),
    budgetCategories: z.array(BudgetCategorySchema).min(1).max(30),
    checklist: z.array(z.string().trim().min(1).max(240)).min(1).max(60),
  })
  .superRefine((data, ctx) => {
    const names = new Set<string>();
    for (let i = 0; i < data.budgetCategories.length; i += 1) {
      const normalized = data.budgetCategories[i].name.toLowerCase();
      if (names.has(normalized)) {
        ctx.addIssue({
          code: "custom",
          path: ["budgetCategories", i, "name"],
          message: `Duplicate budget category: ${data.budgetCategories[i].name}`,
        });
      }
      names.add(normalized);
    }
  });

export type PlanDraft = z.infer<typeof PlanDraftSchema>;

export const FindingSeveritySchema = z.enum(["critical", "major", "minor"]);
export const FindingCategorySchema = z.enum([
  "missing_task",
  "budget",
  "schedule",
  "date",
  "consistency",
  "other",
]);

export const FindingSchema = z.strictObject({
  severity: FindingSeveritySchema,
  category: FindingCategorySchema,
  message: z.string().trim().min(1).max(500),
  suggestion: z.string().trim().min(1).max(500),
});

export type Finding = z.infer<typeof FindingSchema>;

export const ReviewSchema = z
  .strictObject({
    passed: z.boolean(),
    findings: z.array(FindingSchema).max(30),
  })
  .superRefine((data, ctx) => {
    if (
      data.passed &&
      data.findings.some((f) => f.severity === "critical" || f.severity === "major")
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["passed"],
        message: "Review cannot pass when critical or major findings exist.",
      });
    }
  });

export type Review = z.infer<typeof ReviewSchema>;

export const BudgetSummarySchema = z.strictObject({
  currency: z.string().trim().regex(/^[A-Z]{3}$/),
  budget: currencyAmountSchema.gt(0),
  allocated: currencyAmountSchema.min(0),
  remaining: currencyAmountSchema,
});

export type BudgetSummary = z.infer<typeof BudgetSummarySchema>;

export const PlanResponseSchema = z.strictObject({
  plan: z.strictObject({
    schedule: z.array(ScheduleItemSchema).min(1).max(60),
    budgetCategories: z.array(BudgetCategorySchema).min(1).max(30),
    budgetSummary: BudgetSummarySchema,
    checklist: z.array(z.string().trim().min(1).max(240)).min(1).max(60),
  }),
  taskBreakdown: TaskBreakdownSchema,
  review: ReviewSchema,
  correctionAttempted: z.boolean(),
});

export type PlanResponse = z.infer<typeof PlanResponseSchema>;

export const ApiErrorCodeSchema = z.enum([
  "INVALID_REQUEST",
  "CONFIGURATION_ERROR",
  "PLANNING_FAILED",
  "PLANNING_TIMEOUT",
  "RATE_LIMITED",
  "INTERNAL_ERROR",
]);

export type ApiErrorCode = z.infer<typeof ApiErrorCodeSchema>;

export interface ApiErrorIssue {
  path: string;
  message: string;
}

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    requestId: string;
    issues?: ApiErrorIssue[];
  };
}
