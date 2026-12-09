import { PlanningError } from "./errors";

/**
 * Parses a raw agent response as a single strict JSON object.
 * Rejects empty output, markdown fences, prose wrappers, and non-object JSON values.
 */
export function parseStrictJsonObject(rawText: string | null | undefined, phase: string): unknown {
  if (typeof rawText !== "string") {
    throw new PlanningError("Agent returned an empty response.", phase);
  }

  const trimmed = rawText.trim();
  if (!trimmed.startsWith("{") || !trimmed.endsWith("}")) {
    throw new PlanningError("Agent output was not a single JSON object.", phase);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new PlanningError("Agent returned malformed JSON.", phase);
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new PlanningError("Agent JSON output must be an object.", phase);
  }

  return parsed;
}

/** Detects whether an error represents an abort/timeout signal. */
export function isAbortOrTimeoutError(err: unknown): boolean {
  if (!(err instanceof Error)) {
    return false;
  }

  const name = err.name.toLowerCase();
  const message = err.message.toLowerCase();
  return (
    name === "aborterror" ||
    name === "timeouterror" ||
    name === "apiuseraborterror" ||
    message.includes("aborted") ||
    message.includes("timeout") ||
    message.includes("timed out")
  );
}
