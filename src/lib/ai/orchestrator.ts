import {
  validatePlanDraftForRequest,
  validateTaskBreakdownForRequest,
} from "@/lib/planning/checks";
import {
  PlanDraftSchema,
  PlanResponseSchema,
  ReviewSchema,
  TaskBreakdownSchema,
  type Finding,
  type PlanDraft,
  type PlanRequest,
  type PlanResponse,
  type Review,
  type TaskBreakdown,
} from "@/lib/planning/schemas";
import { assertProviderConfig, getPlanningTimeoutMs } from "./config";
import { runDevilsAdvocate, type DevilsAdvocateInput } from "./devils-advocate";
import { PlanningError, PlanningTimeoutError } from "./errors";
import { runMastermind } from "./mastermind";
import { runWorkhorse, type WorkhorseInput } from "./workhorse";

export interface PlanningAdapters {
  mastermind: (request: PlanRequest, signal?: AbortSignal) => Promise<TaskBreakdown>;
  workhorse: (input: WorkhorseInput, signal?: AbortSignal) => Promise<PlanDraft>;
  devilsAdvocate: (input: DevilsAdvocateInput, signal?: AbortSignal) => Promise<Review>;
}

export interface OrchestratePlanOptions {
  request: PlanRequest;
  adapters?: PlanningAdapters;
  timeoutMs?: number;
  requestId?: string;
}

const DEFAULT_ADAPTERS: PlanningAdapters = {
  mastermind: runMastermind,
  workhorse: runWorkhorse,
  devilsAdvocate: runDevilsAdvocate,
};

function mergeDeterministicFindings(review: Review, deterministicFindings: Finding[]): Review {
  if (deterministicFindings.length === 0) {
    return review;
  }

  const existingMessages = new Set(review.findings.map((f) => f.message));
  const combined = [...deterministicFindings];
  for (const finding of review.findings) {
    if (!existingMessages.has(finding.message)) {
      combined.push(finding);
    }
  }

  return {
    passed: false,
    findings: combined.slice(0, 30),
  };
}

function createPhaseTimeoutSignal(
  overallSignal: AbortSignal,
  remainingMs: number,
  perPhaseMaxMs: number,
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const phaseTimeoutMs = Math.max(100, Math.min(remainingMs, perPhaseMaxMs));

  const onOverallAbort = () => controller.abort();
  if (overallSignal.aborted) {
    controller.abort();
  } else {
    overallSignal.addEventListener("abort", onOverallAbort, { once: true });
  }

  const timer = setTimeout(() => controller.abort(), phaseTimeoutMs);

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      overallSignal.removeEventListener("abort", onOverallAbort);
    },
  };
}

async function runWithTimeout<T>(
  phase: string,
  deadlineMs: number,
  perPhaseCapMs: number,
  overallSignal: AbortSignal,
  fn: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  const remainingMs = deadlineMs - Date.now();
  if (remainingMs <= 0 || overallSignal.aborted) {
    throw new PlanningTimeoutError(`Planning exceeded timeout before ${phase}.`, phase);
  }

  const { signal, cleanup } = createPhaseTimeoutSignal(overallSignal, remainingMs, perPhaseCapMs);
  try {
    return await fn(signal);
  } catch (err) {
    if (overallSignal.aborted || signal.aborted) {
      if (err instanceof PlanningTimeoutError) {
        throw err;
      }
      throw new PlanningTimeoutError(`Planning timed out during ${phase}.`, phase);
    }
    throw err;
  } finally {
    cleanup();
  }
}

/**
 * Runs Mastermind -> Workhorse -> Devil's Advocate sequentially,
 * allowing at most one Workhorse revision + Devil's Advocate re-review cycle.
 */
export async function orchestratePlan(options: OrchestratePlanOptions): Promise<PlanResponse> {
  const { request, requestId } = options;
  const usingDefaultAdapters = !options.adapters;
  const adapters = options.adapters ?? DEFAULT_ADAPTERS;

  if (usingDefaultAdapters) {
    assertProviderConfig();
  }

  const totalTimeoutMs = options.timeoutMs ?? getPlanningTimeoutMs();
  const perPhaseCapMs = Math.max(2_000, Math.floor(totalTimeoutMs * 0.55));
  const startedAt = Date.now();
  const deadlineMs = startedAt + totalTimeoutMs;

  const overallController = new AbortController();
  const overallTimer = setTimeout(() => overallController.abort(), totalTimeoutMs);

  try {
    // 1. Mastermind
    const rawBreakdown = await runWithTimeout(
      "mastermind",
      deadlineMs,
      perPhaseCapMs,
      overallController.signal,
      (signal) => adapters.mastermind(request, signal),
    );
    const breakdownParsed = TaskBreakdownSchema.safeParse(rawBreakdown);
    if (!breakdownParsed.success) {
      throw new PlanningError("Mastermind output failed TaskBreakdown validation.", "mastermind");
    }
    const taskBreakdown = breakdownParsed.data;
    const breakdownFindings = validateTaskBreakdownForRequest(taskBreakdown, request);
    if (breakdownFindings.length > 0) {
      throw new PlanningError("Mastermind task dates violated event date or dependency ordering.", "mastermind");
    }

    // 2. Workhorse (initial draft)
    const rawInitialDraft = await runWithTimeout(
      "workhorse",
      deadlineMs,
      perPhaseCapMs,
      overallController.signal,
      (signal) => adapters.workhorse({ request, taskBreakdown }, signal),
    );
    const initialDraftParsed = PlanDraftSchema.safeParse(rawInitialDraft);
    if (!initialDraftParsed.success) {
      throw new PlanningError("Workhorse output failed PlanDraft validation.", "workhorse");
    }
    const initialDraft = initialDraftParsed.data;
    const initialDeterministic = validatePlanDraftForRequest(initialDraft, taskBreakdown, request);

    // 3. Devil's Advocate (initial review)
    const rawInitialReview = await runWithTimeout(
      "devils_advocate",
      deadlineMs,
      perPhaseCapMs,
      overallController.signal,
      (signal) =>
        adapters.devilsAdvocate({ request, taskBreakdown, planDraft: initialDraft }, signal),
    );
    const initialReviewParsed = ReviewSchema.safeParse(rawInitialReview);
    if (!initialReviewParsed.success) {
      throw new PlanningError("Devil's Advocate output failed Review validation.", "devils_advocate");
    }

    const initialReview = mergeDeterministicFindings(
      initialReviewParsed.data,
      initialDeterministic.findings,
    );

    if (initialReview.passed && initialDeterministic.valid) {
      const response: PlanResponse = {
        plan: {
          schedule: initialDraft.schedule,
          budgetCategories: initialDraft.budgetCategories,
          budgetSummary: initialDeterministic.budgetSummary,
          checklist: initialDraft.checklist,
        },
        taskBreakdown,
        review: initialReview,
        correctionAttempted: false,
      };
      return PlanResponseSchema.parse(response);
    }

    // 4. Single correction pass: Workhorse revision
    const rawRevisedDraft = await runWithTimeout(
      "workhorse_revision",
      deadlineMs,
      perPhaseCapMs,
      overallController.signal,
      (signal) =>
        adapters.workhorse(
          {
            request,
            taskBreakdown,
            previousDraft: initialDraft,
            reviewFindings: initialReview.findings,
          },
          signal,
        ),
    );
    const revisedDraftParsed = PlanDraftSchema.safeParse(rawRevisedDraft);
    if (!revisedDraftParsed.success) {
      throw new PlanningError("Revised Workhorse output failed PlanDraft validation.", "workhorse_revision");
    }
    const revisedDraft = revisedDraftParsed.data;
    const finalDeterministic = validatePlanDraftForRequest(revisedDraft, taskBreakdown, request);

    // 5. Final Devil's Advocate review (no further retries after this)
    const rawFinalReview = await runWithTimeout(
      "devils_advocate_final",
      deadlineMs,
      perPhaseCapMs,
      overallController.signal,
      (signal) =>
        adapters.devilsAdvocate(
          {
            request,
            taskBreakdown,
            planDraft: revisedDraft,
            isFinalReview: true,
          },
          signal,
        ),
    );
    const finalReviewParsed = ReviewSchema.safeParse(rawFinalReview);
    if (!finalReviewParsed.success) {
      throw new PlanningError("Final Devil's Advocate output failed Review validation.", "devils_advocate_final");
    }

    // Never allow a failing deterministic check to return as a valid plan.
    if (!finalDeterministic.valid) {
      throw new PlanningError(
        "Revised plan still violated budget, date, or dependency constraints.",
        "final_validation",
      );
    }

    const finalResponse: PlanResponse = {
      plan: {
        schedule: revisedDraft.schedule,
        budgetCategories: revisedDraft.budgetCategories,
        budgetSummary: finalDeterministic.budgetSummary,
        checklist: revisedDraft.checklist,
      },
      taskBreakdown,
      review: finalReviewParsed.data,
      correctionAttempted: true,
    };

    return PlanResponseSchema.parse(finalResponse);
  } catch (err) {
    if (requestId) {
      const code =
        err instanceof PlanningTimeoutError
          ? err.code
          : err instanceof PlanningError
            ? err.code
            : "INTERNAL_ERROR";
      const phase =
        err instanceof PlanningTimeoutError || err instanceof PlanningError ? err.phase : "orchestrator";
      const reason = err instanceof Error ? err.message : "unknown";
      console.error(
        JSON.stringify({
          event: "planning_failed",
          requestId,
          code,
          phase,
          reason,
          durationMs: Date.now() - startedAt,
        }),
      );
    }
    throw err;
  } finally {
    clearTimeout(overallTimer);
  }
}
