// The AI model used by the whole app. To change the model, change it here only.
// The API key is read from GOOGLE_GENERATIVE_AI_API_KEY in .env.local.

import { google } from "@ai-sdk/google";
import { AISDKError, APICallError, LoadAPIKeyError, RetryError } from "ai";

// Use these settings in every AI call: generateText({ ...aiSettings, prompt })
export const aiSettings = {
  model: google("gemini-3.5-flash-lite"),
  // If we hit the free limit, the AI SDK waits 2, 4, 8, 16 then 32 seconds
  // between tries. That is about a minute, so a per-minute limit can reset.
  maxRetries: 5,
};

// Turns an AI error into a clear message for people.
export function getAiErrorMessage(error: unknown) {
  // After several tries, the real error is inside the RetryError.
  const cause = RetryError.isInstance(error) ? error.lastError : error;

  if (LoadAPIKeyError.isInstance(cause)) {
    return "The API key is missing. Add GOOGLE_GENERATIVE_AI_API_KEY to .env.local.";
  }
  if (APICallError.isInstance(cause) && cause.statusCode === 429) {
    return "The Gemini usage limit has been reached. We waited and tried again, but it is still blocked. Try again in a few minutes, or tomorrow if the daily limit is used up.";
  }
  const message = cause instanceof Error ? cause.message : "Unknown error";
  // Errors from our own code already have a clear message.
  return AISDKError.isInstance(cause) ? `The AI request failed: ${message}` : message;
}
