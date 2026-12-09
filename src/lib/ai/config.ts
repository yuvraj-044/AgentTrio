import "server-only";
import { ConfigurationError } from "./errors";
import { parseCsvEnvList } from "./load-balancer";

export const DEFAULT_GEMINI_MODEL = "gemini-3.1-flash-lite";
export const DEFAULT_GEMINI_FALLBACK_MODELS = [
  "gemini-flash-lite-latest",
  "gemini-3-flash-preview",
] as const;
export const DEFAULT_GROQ_MODEL = "openai/gpt-oss-120b";
export const DEFAULT_GROQ_FALLBACK_MODELS = ["llama-3.3-70b-versatile"] as const;
export const DEFAULT_PLANNING_TIMEOUT_MS = 50_000;
export const MIN_PLANNING_TIMEOUT_MS = 5_000;
export const MAX_PLANNING_TIMEOUT_MS = 290_000;

export function getGeminiApiKeys(): string[] {
  const pool = parseCsvEnvList(process.env.GEMINI_API_KEYS);
  const single = process.env.GEMINI_API_KEY?.trim();
  if (single && !pool.includes(single)) {
    return [single, ...pool];
  }
  return pool;
}

export function getGroqApiKeys(): string[] {
  const pool = parseCsvEnvList(process.env.GROQ_API_KEYS);
  const single = process.env.GROQ_API_KEY?.trim();
  if (single && !pool.includes(single)) {
    return [single, ...pool];
  }
  return pool;
}

export function getGeminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_GEMINI_MODEL;
}

export function getGeminiModels(): string[] {
  const primary = getGeminiModel();
  const configuredFallbacks = process.env.GEMINI_FALLBACK_MODELS?.trim();
  const fallbacks = configuredFallbacks
    ? parseCsvEnvList(configuredFallbacks)
    : [...DEFAULT_GEMINI_FALLBACK_MODELS];

  const seen = new Set<string>([primary]);
  const all = [primary];
  for (const model of fallbacks) {
    if (!seen.has(model)) {
      seen.add(model);
      all.push(model);
    }
  }
  return all;
}

export function getGeminiFallbackModels(): string[] {
  return getGeminiModels().slice(1);
}

export function isGeminiLoadBalancingEnabled(): boolean {
  return process.env.GEMINI_LOAD_BALANCE?.trim().toLowerCase() === "true";
}

export function getGroqModel(): string {
  const configured = process.env.GROQ_MODEL?.trim();
  return configured && configured.length > 0 ? configured : DEFAULT_GROQ_MODEL;
}

export function getGroqModels(): string[] {
  const primary = getGroqModel();
  const configuredFallbacks = process.env.GROQ_FALLBACK_MODELS?.trim();
  const fallbacks = configuredFallbacks
    ? parseCsvEnvList(configuredFallbacks)
    : [...DEFAULT_GROQ_FALLBACK_MODELS];

  const seen = new Set<string>([primary]);
  const all = [primary];
  for (const model of fallbacks) {
    if (!seen.has(model)) {
      seen.add(model);
      all.push(model);
    }
  }
  return all;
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

  if (getGeminiApiKeys().length === 0) {
    missing.push("GEMINI_API_KEY");
  }
  if (getGroqApiKeys().length === 0) {
    missing.push("GROQ_API_KEY");
  }

  if (missing.length > 0) {
    throw new ConfigurationError(
      `Missing required server environment variable(s): ${missing.join(", ")}.`,
    );
  }
}
