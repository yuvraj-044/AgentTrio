import { describe, expect, it } from "vitest";
import { parseStrictJsonObject } from "@/lib/ai/json";
import {
  computeBudgetSummary,
  validatePlanDraftForRequest,
  validateTaskBreakdownForRequest,
} from "@/lib/planning/checks";
import { getTodayUtcDateString } from "@/lib/planning/dates";
import {
  PlanDraftSchema,
  PlanRequestSchema,
  ReviewSchema,
  TaskBreakdownSchema,
  type PlanDraft,
  type PlanRequest,
  type TaskBreakdown,
} from "@/lib/planning/schemas";

const FUTURE_DATE = "2028-06-15";

const VALID_REQUEST: PlanRequest = {
  eventType: "Birthday dinner",
  eventDate: FUTURE_DATE,
  budget: 2500,
  guestCount: 35,
  currency: "USD",
  description: "Outdoor family celebration",
  preferences: ["Vegetarian options"],
};

const VALID_BREAKDOWN: TaskBreakdown = {
  tasks: [
    {
      id: "venue",
      title: "Book venue",
      description: "Compare accessible venues.",
      priority: "high",
      dueDate: "2028-05-01",
      dependsOn: [],
      instructions: "Confirm capacity for 35 guests.",
    },
    {
      id: "catering",
      title: "Confirm catering",
      description: "Finalize vegetarian menu.",
      priority: "high",
      dueDate: "2028-05-15",
      dependsOn: ["venue"],
      instructions: "Send guest count and dietary notes.",
    },
  ],
};

const VALID_DRAFT: PlanDraft = {
  schedule: [
    {
      taskId: "venue",
      title: "Book venue",
      date: "2028-05-01",
      time: "10:00",
      description: "Reserve accessible patio.",
    },
    {
      taskId: "catering",
      title: "Confirm catering",
      date: "2028-05-15",
      time: "14:00",
      description: "Finalize vegetarian menu.",
    },
  ],
  budgetCategories: [
    { name: "Venue", amount: 1200.5, notes: "Patio reservation." },
    { name: "Catering", amount: 999.5, notes: "Includes vegetarian dishes." },
  ],
  checklist: ["Confirm venue capacity", "Send menu preferences"],
};

describe("PlanRequestSchema", () => {
  it("accepts a valid request and defaults currency to USD", () => {
    const parsed = PlanRequestSchema.parse({
      eventType: "  Team offsite ",
      eventDate: FUTURE_DATE,
      budget: 1500.25,
      guestCount: 20,
    });

    expect(parsed.eventType).toBe("Team offsite");
    expect(parsed.currency).toBe("USD");
  });

  it("rejects invalid calendar dates, past dates, and bad numbers", () => {
    expect(
      PlanRequestSchema.safeParse({
        eventType: "Dinner",
        eventDate: "2027-02-29",
        budget: 500,
        guestCount: 10,
      }).success,
    ).toBe(false);

    expect(
      PlanRequestSchema.safeParse({
        eventType: "Dinner",
        eventDate: "2020-01-01",
        budget: 500,
        guestCount: 10,
      }).success,
    ).toBe(false);

    expect(
      PlanRequestSchema.safeParse({
        eventType: "Dinner",
        eventDate: getTodayUtcDateString(),
        budget: 0,
        guestCount: 10,
      }).success,
    ).toBe(false);

    expect(
      PlanRequestSchema.safeParse({
        eventType: "Dinner",
        eventDate: FUTURE_DATE,
        budget: 100.123,
        guestCount: 10,
      }).success,
    ).toBe(false);

    expect(
      PlanRequestSchema.safeParse({
        eventType: "Dinner",
        eventDate: FUTURE_DATE,
        budget: 100,
        guestCount: 10.5,
      }).success,
    ).toBe(false);
  });

  it("rejects undeclared properties", () => {
    expect(
      PlanRequestSchema.safeParse({
        ...VALID_REQUEST,
        unexpected: true,
      }).success,
    ).toBe(false);
  });
});

describe("Agent schemas and deterministic checks", () => {
  it("rejects unknown, self, and cyclic dependencies", () => {
    const unknownDep = TaskBreakdownSchema.safeParse({
      tasks: [{ ...VALID_BREAKDOWN.tasks[0], dependsOn: ["missing"] }],
    });
    expect(unknownDep.success).toBe(false);

    const selfDep = TaskBreakdownSchema.safeParse({
      tasks: [{ ...VALID_BREAKDOWN.tasks[0], dependsOn: ["venue"] }],
    });
    expect(selfDep.success).toBe(false);

    const cyclic = TaskBreakdownSchema.safeParse({
      tasks: [
        { ...VALID_BREAKDOWN.tasks[0], dependsOn: ["catering"] },
        { ...VALID_BREAKDOWN.tasks[1], dependsOn: ["venue"] },
      ],
    });
    expect(cyclic.success).toBe(false);
  });

  it("rejects duplicate budget categories and major findings paired with passed: true", () => {
    const dupCat = PlanDraftSchema.safeParse({
      ...VALID_DRAFT,
      budgetCategories: [
        { name: "Venue", amount: 100 },
        { name: "venue", amount: 200 },
      ],
    });
    expect(dupCat.success).toBe(false);

    const badReview = ReviewSchema.safeParse({
      passed: true,
      findings: [
        {
          severity: "major",
          category: "budget",
          message: "Missing contingency",
          suggestion: "Add contingency",
        },
      ],
    });
    expect(badReview.success).toBe(false);
  });

  it("computes budget summary accurately in integer cents", () => {
    const summary = computeBudgetSummary(
      [
        { amount: 19.99 },
        { amount: 30.01 },
        { amount: 0.1 },
      ],
      100,
      "USD",
    );

    expect(summary.allocated).toBe(50.1);
    expect(summary.remaining).toBe(49.9);
  });

  it("detects budget overflow, post-event dates, and prerequisite schedule conflicts", () => {
    const overflowDraft: PlanDraft = {
      ...VALID_DRAFT,
      budgetCategories: [
        { name: "Venue", amount: 2000 },
        { name: "Catering", amount: 600 },
      ],
    };
    const overflowCheck = validatePlanDraftForRequest(overflowDraft, VALID_BREAKDOWN, VALID_REQUEST);
    expect(overflowCheck.valid).toBe(false);
    expect(overflowCheck.findings.some((f) => f.category === "budget")).toBe(true);

    const badScheduleOrder: PlanDraft = {
      ...VALID_DRAFT,
      schedule: [
        { ...VALID_DRAFT.schedule[0], date: "2028-05-20" },
        { ...VALID_DRAFT.schedule[1], date: "2028-05-10" },
      ],
    };
    const orderCheck = validatePlanDraftForRequest(badScheduleOrder, VALID_BREAKDOWN, VALID_REQUEST);
    expect(orderCheck.valid).toBe(false);
    expect(orderCheck.findings.some((f) => f.category === "schedule")).toBe(true);

    const afterEventBreakdown: TaskBreakdown = {
      tasks: [{ ...VALID_BREAKDOWN.tasks[0], dueDate: "2028-06-20" }],
    };
    const dateFindings = validateTaskBreakdownForRequest(afterEventBreakdown, VALID_REQUEST);
    expect(dateFindings.length).toBeGreaterThan(0);
  });

  it("rejects extra prose or markdown fences in strict JSON parser", () => {
    expect(() => parseStrictJsonObject('Here is JSON: {"ok":true}', "test")).toThrow();
    expect(() => parseStrictJsonObject('```json\n{"ok":true}\n```', "test")).toThrow();
    expect(parseStrictJsonObject('{"tasks": []}', "test")).toEqual({ tasks: [] });
  });
});
