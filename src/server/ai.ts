import "server-only";
import type { z } from "zod";
import { AiError } from "./errors";
import { askGemini } from "./gemini";

export type AiRequest<S extends z.ZodType> = {
  system: string;
  prompt: string;
  /** A PDF for the AI to look at, in base64. */
  pdf?: string;
  schema: S;
  effort: "low" | "medium";
};

/** Who receives the interview, for the privacy page. */
export const AI_NAME = "Google's Gemini";

/** Google AI Studio's free plan has looser data terms than Vertex AI, so the privacy page says so. */
export const USES_AI_STUDIO = Boolean(process.env.GEMINI_API_KEY);

/** Asks the AI one question and returns a reply that matches the schema. Throws AiError. */
export async function askAi<S extends z.ZodType>(request: AiRequest<S>): Promise<z.infer<S>> {
  try {
    return await askGemini(request);
  } catch (error) {
    // Now and then a reply is cut short or malformed. A second try nearly always works.
    if (error instanceof AiError && error.kind === "incomplete") return askGemini(request);
    throw error;
  }
}
