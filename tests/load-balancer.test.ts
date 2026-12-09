import { describe, expect, it } from "vitest";
import {
  buildAttemptTargets,
  parseCsvEnvList,
  RoundRobinCursor,
} from "@/lib/ai/load-balancer";

describe("load balancer", () => {
  it("parses and deduplicates comma-separated env values", () => {
    expect(parseCsvEnvList(" k1 , k2, k1 , , k3 ")).toEqual(["k1", "k2", "k3"]);
    expect(parseCsvEnvList(undefined)).toEqual([]);
  });

  it("rotates keys across concurrent calls while keeping failover coverage", () => {
    const keyCursor = new RoundRobinCursor();
    const keys = ["key-a", "key-b"];
    const models = ["m1", "m2", "m3"];

    const req1 = buildAttemptTargets({ keys, models, keyCursor, maxAttempts: 4 });
    const req2 = buildAttemptTargets({ keys, models, keyCursor, maxAttempts: 4 });

    expect(req1[0]).toEqual({ apiKey: "key-a", keySlot: 1, model: "m1" });
    expect(req2[0]).toEqual({ apiKey: "key-b", keySlot: 2, model: "m1" });
    expect(req1).toHaveLength(3);
    expect(req1.map((t) => t.model)).toEqual(["m1", "m2", "m3"]);
  });

  it("rotates models too when rotateModels is enabled", () => {
    const keyCursor = new RoundRobinCursor();
    const modelCursor = new RoundRobinCursor();
    const keys = ["key-a", "key-b"];
    const models = ["m1", "m2"];

    const req1 = buildAttemptTargets({
      keys,
      models,
      keyCursor,
      modelCursor,
      rotateModels: true,
    });
    const req2 = buildAttemptTargets({
      keys,
      models,
      keyCursor,
      modelCursor,
      rotateModels: true,
    });

    expect(req1[0]).toEqual({ apiKey: "key-a", keySlot: 1, model: "m1" });
    expect(req2[0]).toEqual({ apiKey: "key-b", keySlot: 2, model: "m2" });
  });
});
