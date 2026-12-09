import "server-only";
import { ConfigurationError } from "./errors";

export const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";
export const DEFAULT_GEMINI_FALLBACK_MODELS = [
  "gemini-3.1-flash-lite",
  "gemini-3-flash-preview",
  "gemini-flash-lite-latest",
] as const;
export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
export const DEFAULT_PLANNING_TIMEOUT_MS = 50_000;
export const MIN_PLANNING_TIMEOUT_MS = 5_000;
export const MAX_PLANNING_TIMEOUT_MS = 290_000;

export function getGeminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_GEMINI_MODEL;
}

export function getGeminiFallbackModels(): string[] {
  const raw = process.env.GEMINI_FALLBACK_MODELS?.trim();
  const candidates = raw
    ? raw
        .split(",")
        .map((m) => m.trim())
        .filter((m) => m.length > 0)
    : [...DEFAULT_GEMINI_FALLBACK_MODELS];

  const primary = getGeminiModel();
  const seen = new Set<string>([primary]);
  const deduped: string[] = [];
  for (const model of candidates) {
    if (!seen.has(model)) {
      seen.add(model);
      deduped.push(model);
    }
  }
  return deduped;
}

export function getGroqModel(): string {
  const configured = process.env.GROQ_MODEL?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_GROQ_MODEL;
}

export function getPlanningTimeoutMs(): number {
  const raw = process.env.PLANNING_TIMEOUT_MS?.trim();
  if (!raw) {
    return DEFAULT_PLANNING_TIMEOUT_MS;
  }

  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    return DEFAULT_PLANNING_TIMEOUT_MS;
  }

  return Math.min(MAX_PLANNING_TIMEOUT_MS, Math.max(MIN_PLANNING_TIMEOUT_MS, Math.round(parsed)));
}

/**
 * Verifies required provider environment variables exist without exposing their values.
 * Throws `ConfigurationError` when any required key is missing or empty.
 */
export function assertProviderConfig(): void {
  const missing: string[] = [];

  if (!process.env.GEMINI_API_KEY?.trim()) {
    missing.push("GEMINI_API_KEY");
  }
  if (!process.env.GROQ_API_KEY?.trim()) {
    missing.push("GROQ_API_KEY");
  }

  if (missing.length > 0) {
    throw new ConfigurationError(
      `Missing required server environment variable(s): ${missing.join(", ")}.`,
    );
  }
}
