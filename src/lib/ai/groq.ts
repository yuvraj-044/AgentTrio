import "server-only";
import OpenAI from "openai";
import { getGroqApiKeys, getGroqModel } from "./config";
import { ConfigurationError } from "./errors";

export const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
export const GROQ_MODEL = getGroqModel();

export function getGroqClient(explicitApiKey?: string) {
  const apiKey = explicitApiKey?.trim() || getGroqApiKeys()[0];
  if (!apiKey) {
    throw new ConfigurationError("Missing required server environment variable: GROQ_API_KEY.");
  }

  return new OpenAI({
    apiKey,
    baseURL: GROQ_BASE_URL,
  });
}
