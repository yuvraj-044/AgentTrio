import "server-only";
import { GoogleGenAI, type Schema } from "@google/genai";
import {
  getGeminiApiKeys,
  getGeminiModel,
  getGeminiModels,
  isGeminiLoadBalancingEnabled,
} from "./config";
import { ConfigurationError, PlanningError, PlanningTimeoutError } from "./errors";
import { isAbortOrTimeoutError } from "./json";
import { buildAttemptTargets, RoundRobinCursor } from "./load-balancer";

export const GEMINI_MODEL = getGeminiModel();

const PRIMARY_ATTEMPT_TIMEOUT_MS = 7_500;
const geminiKeyCursor = new RoundRobinCursor();
const geminiModelCursor = new RoundRobinCursor();

export function getGeminiClient(explicitApiKey?: string) {
  const apiKey = explicitApiKey?.trim() || getGeminiApiKeys()[0];
  if (!apiKey) {
    throw new ConfigurationError("Missing required server environment variable: GEMINI_API_KEY.");
  }

  return new GoogleGenAI({ apiKey });
}

function getThinkingConfigForModel(model: string) {
  if (model.startsWith("gemini-3") || model.startsWith("gemini-4")) {
    return { thinkingBudget: 0 };
  }
  return undefined;
}

interface GeminiJsonRequest {
  phase: string;
  contents: string;
  systemInstruction: string;
  responseSchema: Schema;
  temperature: number;
  signal?: AbortSignal;
}

function createAttemptSignal(
  parentSignal: AbortSignal | undefined,
  attemptTimeoutMs: number | null,
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();

  const onParentAbort = () => controller.abort();
  if (parentSignal) {
    if (parentSignal.aborted) {
      controller.abort();
    } else {
      parentSignal.addEventListener("abort", onParentAbort, { once: true });
    }
  }

  const timer =
    attemptTimeoutMs !== null ? setTimeout(() => controller.abort(), attemptTimeoutMs) : null;

  return {
    signal: controller.signal,
    cleanup: () => {
      if (timer !== null) {
        clearTimeout(timer);
      }
      parentSignal?.removeEventListener("abort", onParentAbort);
    },
  };
}

/**
 * Invokes Gemini structured JSON generation with round-robin API-key/model load
 * balancing and bounded failover when a target is unavailable, rate-limited, or slow.
 */
export async function generateGeminiJson({
  phase,
  contents,
  systemInstruction,
  responseSchema,
  temperature,
  signal,
}: GeminiJsonRequest): Promise<string | undefined> {
  const keys = getGeminiApiKeys();
  if (keys.length === 0) {
    throw new ConfigurationError("Missing required server environment variable: GEMINI_API_KEY.");
  }

  const targets = buildAttemptTargets({
    keys,
    models: getGeminiModels(),
    keyCursor: geminiKeyCursor,
    modelCursor: geminiModelCursor,
    rotateModels: isGeminiLoadBalancingEnabled(),
    maxAttempts: 4,
  });

  for (let i = 0; i < targets.length; i += 1) {
    const target = targets[i];
    const hasNextFallback = i < targets.length - 1;

    if (signal?.aborted) {
      throw new PlanningTimeoutError(
        `${phase} exceeded timeout before calling ${target.model}.`,
        phase,
      );
    }

    const client = getGeminiClient(target.apiKey);
    const attempt = createAttemptSignal(
      signal,
      hasNextFallback ? PRIMARY_ATTEMPT_TIMEOUT_MS : null,
    );
    const thinkingConfig = getThinkingConfigForModel(target.model);

    try {
      const response = await client.models.generateContent({
        model: target.model,
        contents,
        config: {
          systemInstruction,
          temperature,
          ...(thinkingConfig ? { thinkingConfig } : {}),
          responseMimeType: "application/json",
          responseSchema,
          abortSignal: attempt.signal,
        },
      });
      return response.text;
    } catch (err) {
      if (err instanceof ConfigurationError) {
        throw err;
      }

      if (signal?.aborted) {
        throw new PlanningTimeoutError(`${phase} timed out waiting for Gemini.`, phase);
      }

      if (hasNextFallback) {
        const next = targets[i + 1];
        console.warn(
          JSON.stringify({
            event: "gemini_failover",
            phase,
            failedModel: target.model,
            failedKeySlot: target.keySlot,
            nextModel: next.model,
            nextKeySlot: next.keySlot,
          }),
        );
        continue;
      }

      if (isAbortOrTimeoutError(err)) {
        throw new PlanningTimeoutError(`${phase} timed out across all Gemini targets.`, phase);
      }
      throw new PlanningError(`${phase} provider request failed.`, phase);
    } finally {
      attempt.cleanup();
    }
  }

  throw new PlanningError(`${phase} provider request failed.`, phase);
}
