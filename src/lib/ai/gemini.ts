import "server-only";
import { GoogleGenAI, type Schema } from "@google/genai";
import { getGeminiFallbackModels, getGeminiModel } from "./config";
import { ConfigurationError, PlanningError, PlanningTimeoutError } from "./errors";
import { isAbortOrTimeoutError } from "./json";

export const GEMINI_MODEL = getGeminiModel();

const PRIMARY_ATTEMPT_TIMEOUT_MS = 14_000;

export function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ConfigurationError("Missing required server environment variable: GEMINI_API_KEY.");
  }

  return new GoogleGenAI({ apiKey });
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
 * Invokes Gemini structured JSON generation with bounded failover across
 * configured fallback models when the primary model is unavailable or slow.
 */
export async function generateGeminiJson({
  phase,
  contents,
  systemInstruction,
  responseSchema,
  temperature,
  signal,
}: GeminiJsonRequest): Promise<string | undefined> {
  const client = getGeminiClient();
  const models = [getGeminiModel(), ...getGeminiFallbackModels()];

  for (let i = 0; i < models.length; i += 1) {
    const model = models[i];
    const hasNextFallback = i < models.length - 1;

    if (signal?.aborted) {
      throw new PlanningTimeoutError(`${phase} exceeded timeout before calling ${model}.`, phase);
    }

    const attempt = createAttemptSignal(
      signal,
      hasNextFallback ? PRIMARY_ATTEMPT_TIMEOUT_MS : null,
    );

    try {
      const response = await client.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          temperature,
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
        console.warn(
          JSON.stringify({
            event: "gemini_model_fallback",
            phase,
            failedModel: model,
            nextModel: models[i + 1],
          }),
        );
        continue;
      }

      if (isAbortOrTimeoutError(err)) {
        throw new PlanningTimeoutError(`${phase} timed out across all Gemini models.`, phase);
      }
      throw new PlanningError(`${phase} provider request failed.`, phase);
    } finally {
      attempt.cleanup();
    }
  }

  throw new PlanningError(`${phase} provider request failed.`, phase);
}
