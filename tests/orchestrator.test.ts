import { describe, expect, it, vi } from "vitest";
import { PlanningError, PlanningTimeoutError } from "@/lib/ai/errors";
import { orchestratePlan, type PlanningAdapters } from "@/lib/ai/orchestrator";
import type { PlanDraft, PlanRequest, Review, TaskBreakdown } from "@/lib/planning/schemas";

const BASE_REQUEST: PlanRequest = {
  eventType: "Product launch reception",
  eventDate: "2028-07-10",
  budget: 2000,
  guestCount: 50,
  currency: "USD",
  description: "Evening networking reception",
  preferences: ["Mocktails available"],
};

const VALID_BREAKDOWN: TaskBreakdown = {
  tasks: [
    {
      id: "venue",
      title: "Secure venue",
      description: "Reserve event space.",
      priority: "high",
      dueDate: "2028-06-01",
      dependsOn: [],
      instructions: "Confirm AV and seating.",
    },
    {
      id: "drinks",
      title: "Order beverages",
      description: "Arrange mocktail bar.",
      priority: "medium",
      dueDate: "2028-06-20",
      dependsOn: ["venue"],
      instructions: "Confirm non-alcoholic selection.",
    },
  ],
};

const VALID_DRAFT: PlanDraft = {
  schedule: [
    {
      taskId: "venue",
      title: "Secure venue",
      date: "2028-06-01",
      time: "10:00",
      description: "Sign venue hold.",
    },
    {
      taskId: "drinks",
      title: "Order beverages",
      date: "2028-06-20",
      time: "14:00",
      description: "Confirm mocktails.",
    },
  ],
  budgetCategories: [
    { name: "Venue", amount: 1100, notes: "Includes tables." },
    { name: "Beverages", amount: 650, notes: "Mocktail package." },
  ],
  checklist: ["Confirm AV setup", "Verify mocktail delivery time"],
};

describe("orchestratePlan", () => {
  it("completes in 3 sequential calls when initial review passes", async () => {
    const callOrder: string[] = [];
    const adapters: PlanningAdapters = {
      mastermind: vi.fn(async () => {
        callOrder.push("mastermind");
        return VALID_BREAKDOWN;
      }),
      workhorse: vi.fn(async () => {
        callOrder.push("workhorse");
        return VALID_DRAFT;
      }),
      devilsAdvocate: vi.fn(async (): Promise<Review> => {
        callOrder.push("devilsAdvocate");
        return { passed: true, findings: [] };
      }),
    };

    const result = await orchestratePlan({ request: BASE_REQUEST, adapters });

    expect(callOrder).toEqual(["mastermind", "workhorse", "devilsAdvocate"]);
    expect(result.correctionAttempted).toBe(false);
    expect(result.review.passed).toBe(true);
    expect(result.plan.budgetSummary).toEqual({
      currency: "USD",
      budget: 2000,
      allocated: 1750,
      remaining: 250,
    });
  });

  it("stops immediately without calling Workhorse when Mastermind output is invalid", async () => {
    const workhorseSpy = vi.fn(async () => VALID_DRAFT);
    const adapters: PlanningAdapters = {
      mastermind: vi.fn(async () => ({ tasks: [] }) as unknown as TaskBreakdown),
      workhorse: workhorseSpy,
      devilsAdvocate: vi.fn(async () => ({ passed: true, findings: [] })),
    };

    await expect(orchestratePlan({ request: BASE_REQUEST, adapters })).rejects.toThrow(
      PlanningError,
    );
    expect(workhorseSpy).not.toHaveBeenCalled();
  });

  it("runs exactly 5 sequential calls when one correction succeeds", async () => {
    const callOrder: string[] = [];
    let workhorseCount = 0;
    let reviewCount = 0;

    const adapters: PlanningAdapters = {
      mastermind: vi.fn(async () => {
        callOrder.push("mastermind");
        return VALID_BREAKDOWN;
      }),
      workhorse: vi.fn(async (input) => {
        workhorseCount += 1;
        callOrder.push(`workhorse_${workhorseCount}`);
        if (workhorseCount === 2) {
          expect(input.reviewFindings?.length).toBeGreaterThan(0);
        }
        return VALID_DRAFT;
      }),
      devilsAdvocate: vi.fn(async (): Promise<Review> => {
        reviewCount += 1;
        callOrder.push(`devilsAdvocate_${reviewCount}`);
        if (reviewCount === 1) {
          return {
            passed: false,
            findings: [
              {
                severity: "major",
                category: "missing_task",
                message: "Need guest check-in signage.",
                suggestion: "Add check-in signage to checklist.",
              },
            ],
          };
        }
        return { passed: true, findings: [] };
      }),
    };

    const result = await orchestratePlan({ request: BASE_REQUEST, adapters });

    expect(callOrder).toEqual([
      "mastermind",
      "workhorse_1",
      "devilsAdvocate_1",
      "workhorse_2",
      "devilsAdvocate_2",
    ]);
    expect(result.correctionAttempted).toBe(true);
    expect(result.review.passed).toBe(true);
  });

  it("never exceeds 5 calls even when second review still fails", async () => {
    const workhorseSpy = vi.fn(async () => VALID_DRAFT);
    const reviewSpy = vi.fn(async (): Promise<Review> => ({
      passed: false,
      findings: [
        {
          severity: "major",
          category: "consistency",
          message: "Tight buffer for AV testing.",
          suggestion: "Allow an extra 30 minutes before doors open.",
        },
      ],
    }));

    const result = await orchestratePlan({
      request: BASE_REQUEST,
      adapters: {
        mastermind: async () => VALID_BREAKDOWN,
        workhorse: workhorseSpy,
        devilsAdvocate: reviewSpy,
      },
    });

    expect(workhorseSpy).toHaveBeenCalledTimes(2);
    expect(reviewSpy).toHaveBeenCalledTimes(2);
    expect(result.correctionAttempted).toBe(true);
    expect(result.review.passed).toBe(false);
    expect(result.review.findings).toHaveLength(1);
  });

  it("triggers correction on budget overflow and rejects if still over budget", async () => {
    const overBudgetDraft: PlanDraft = {
      ...VALID_DRAFT,
      budgetCategories: [
        { name: "Venue", amount: 1500 },
        { name: "Beverages", amount: 800 },
      ],
    };

    const workhorseSpy = vi.fn(async () => overBudgetDraft);
    const adapters: PlanningAdapters = {
      mastermind: async () => VALID_BREAKDOWN,
      workhorse: workhorseSpy,
      devilsAdvocate: async () => ({ passed: true, findings: [] }),
    };

    await expect(orchestratePlan({ request: BASE_REQUEST, adapters })).rejects.toThrow(
      PlanningError,
    );
    expect(workhorseSpy).toHaveBeenCalledTimes(2);
  });

  it("throws PlanningTimeoutError when timeout budget is exceeded", async () => {
    const adapters: PlanningAdapters = {
      mastermind: async (_req, signal) =>
        new Promise((_resolve, reject) => {
          signal?.addEventListener("abort", () => reject(new Error("aborted")));
        }),
      workhorse: async () => VALID_DRAFT,
      devilsAdvocate: async () => ({ passed: true, findings: [] }),
    };

    await expect(
      orchestratePlan({ request: BASE_REQUEST, adapters, timeoutMs: 25 }),
    ).rejects.toThrow(PlanningTimeoutError);
  });
});
