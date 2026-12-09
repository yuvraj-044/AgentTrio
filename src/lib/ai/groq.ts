import "server-only";
import OpenAI from "openai";
import { ConfigurationError } from "./errors";
import { getGroqModel } from "./config";

export const GROQ_BASE_URL = "https://api.groq.com/openai/v1";
export const GROQ_MODEL = getGroqModel();

export function getGroqClient() {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new ConfigurationError("Missing required server environment variable: GROQ_API_KEY.");
  }

  return new OpenAI({
    apiKey,
    baseURL: GROQ_BASE_URL,
  });
}
