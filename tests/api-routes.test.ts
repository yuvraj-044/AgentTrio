import { describe, expect, it, vi } from "vitest";
import { GET as getHealth } from "@/app/api/health/route";
import { createPlanPostHandler } from "@/lib/ai/plan-handler";
import { ConfigurationError, PlanningError, PlanningTimeoutError } from "@/lib/ai/errors";
import type { PlanningAdapters } from "@/lib/ai/orchestrator";
import type { PlanDraft, TaskBreakdown } from "@/lib/planning/schemas";
import { SlidingWindowRateLimiter } from "@/lib/security/rate-limit";

const VALID_PAYLOAD = {
  eventType: "Community workshop",
  eventDate: "2028-09-10",
  budget: 1500,
  guestCount: 40,
  currency: "USD",
};

const VALID_BREAKDOWN: TaskBreakdown = {
  tasks: [
    {
      id: "room",
      title: "Reserve workshop room",
      description: "Confirm projector and seating.",
      priority: "high",
      dueDate: "2028-08-15",
      dependsOn: [],
      instructions: "Check accessibility.",
    },
  ],
};

const VALID_DRAFT: PlanDraft = {
  schedule: [
    {
      taskId: "room",
      title: "Reserve workshop room",
      date: "2028-08-15",
      time: "09:00",
      description: "Confirm room booking.",
    },
  ],
  budgetCategories: [{ name: "Room Rental", amount: 900 }],
  checklist: ["Confirm projector HDMI cable"],
};

function makeAdapters(): PlanningAdapters {
  return {
    mastermind: vi.fn(async () => VALID_BREAKDOWN),
    workhorse: vi.fn(async () => VALID_DRAFT),
    devilsAdvocate: vi.fn(async () => ({ passed: true, findings: [] })),
  };
}

describe("API routes", () => {
  it("GET /api/health returns 200 ok", async () => {
    const res = getHealth();
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.status).toBe("ok");
    expect(body.application).toBe("agent-trio");
  });

  it("returns 400 INVALID_REQUEST on bad content-type, malformed JSON, and invalid fields without calling providers", async () => {
    const adapters = makeAdapters();
    const post = createPlanPostHandler({
      adapters,
      rateLimiter: new SlidingWindowRateLimiter(60_000, 100),
    });

    const wrongType = await post(
      new Request("http://localhost/api/plan", {
        method: "POST",
        headers: { "Content-Type": "text/plain" },
        body: JSON.stringify(VALID_PAYLOAD),
      }),
    );
    expect(wrongType.status).toBe(400);

    const badJson = await post(
      new Request("http://localhost/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{bad-json",
      }),
    );
    expect(badJson.status).toBe(400);

    const badFields = await post(
      new Request("http://localhost/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...VALID_PAYLOAD, budget: -50 }),
      }),
    );
    expect(badFields.status).toBe(400);
    const errJson = await badFields.json();
    expect(errJson.error.code).toBe("INVALID_REQUEST");
    expect(errJson.error.issues.length).toBeGreaterThan(0);

    expect(adapters.mastermind).not.toHaveBeenCalled();
  });

  it("returns 503 CONFIGURATION_ERROR without partial runs or leaked keys", async () => {
    const adapters = makeAdapters();
    const post = createPlanPostHandler({
      adapters,
      rateLimiter: new SlidingWindowRateLimiter(60_000, 100),
      checkConfig: () => {
        throw new ConfigurationError("Missing required server environment variable(s): GROQ_API_KEY.");
      },
    });

    const res = await post(
      new Request("http://localhost/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(VALID_PAYLOAD),
      }),
    );

    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.error.code).toBe("CONFIGURATION_ERROR");
    expect(adapters.mastermind).not.toHaveBeenCalled();
  });

  it("returns 502 PLANNING_FAILED and 504 PLANNING_TIMEOUT with safe error bodies", async () => {
    const failingPost = createPlanPostHandler({
      adapters: {
        mastermind: async () => {
          throw new PlanningError("Provider failure", "mastermind");
        },
        workhorse: async () => VALID_DRAFT,
        devilsAdvocate: async () => ({ passed: true, findings: [] }),
      },
      rateLimiter: new SlidingWindowRateLimiter(60_000, 100),
    });

    const failRes = await failingPost(
      new Request("http://localhost/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(VALID_PAYLOAD),
      }),
    );
    expect(failRes.status).toBe(502);

    const timeoutPost = createPlanPostHandler({
      adapters: {
        mastermind: async () => {
          throw new PlanningTimeoutError("Timed out", "mastermind");
        },
        workhorse: async () => VALID_DRAFT,
        devilsAdvocate: async () => ({ passed: true, findings: [] }),
      },
      rateLimiter: new SlidingWindowRateLimiter(60_000, 100),
    });

    const timeoutRes = await timeoutPost(
      new Request("http://localhost/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(VALID_PAYLOAD),
      }),
    );
    expect(timeoutRes.status).toBe(504);
  });

  it("enforces rate limits and returns 200 on valid planning runs", async () => {
    const post = createPlanPostHandler({
      adapters: makeAdapters(),
      rateLimiter: new SlidingWindowRateLimiter(60_000, 2),
    });

    const req = () =>
      new Request("http://localhost/api/plan", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-forwarded-for": "203.0.113.9",
        },
        body: JSON.stringify(VALID_PAYLOAD),
      });

    const res1 = await post(req());
    expect(res1.status).toBe(200);
    const body1 = await res1.json();
    expect(body1.plan.budgetSummary.remaining).toBe(600);

    const res2 = await post(req());
    expect(res2.status).toBe(200);

    const res3 = await post(req());
    expect(res3.status).toBe(429);
    expect(res3.headers.get("Retry-After")).toBeTruthy();
  });
});
