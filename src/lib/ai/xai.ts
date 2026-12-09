import "server-only";
import OpenAI from "openai";

export const XAI_BASE_URL = "https://api.x.ai/v1";
export const XAI_MODEL = process.env.XAI_MODEL || "grok-4.7";

export function getXaiClient() {
  const apiKey = process.env.XAI_API_KEY;
  if (!apiKey) {
    throw new Error("XAI_API_KEY is not configured.");
  }

  return new OpenAI({
    apiKey,
    baseURL: XAI_BASE_URL,
  });
}
