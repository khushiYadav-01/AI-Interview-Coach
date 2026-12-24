import "server-only";
import { ApiError, FinishReason, GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import type { AiRequest } from "./ai";
import { AiError, aiErrorFor } from "./errors";
import { googleCredentials } from "./google";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const THINKING = { low: ThinkingLevel.LOW, medium: ThinkingLevel.MEDIUM };

const httpOptions = { timeout: 40_000, retryOptions: { attempts: 2 } };

let client: GoogleGenAI | undefined;

/** Uses a Gemini API key from Google AI Studio if there is one. Otherwise signs in to Vertex AI with a Google service account. */
function connect(): GoogleGenAI {
  const { GEMINI_API_KEY, GOOGLE_CLOUD_LOCATION } = process.env;
  if (GEMINI_API_KEY) return new GoogleGenAI({ vertexai: false, apiKey: GEMINI_API_KEY, httpOptions });
  const credentials = googleCredentials();
  return new GoogleGenAI({
    vertexai: true,
    project: credentials.project_id,
    location: GOOGLE_CLOUD_LOCATION || "global",
    googleAuthOptions: { credentials },
    httpOptions,
  });
}

export async function askGemini<S extends z.ZodType>({ system, prompt, pdf, schema, effort }: AiRequest<S>): Promise<z.infer<S>> {
  // Created on first use, so the app builds without credentials.
  client ??= connect();
  const response = await client.models
    .generateContent({
      model: MODEL,
      contents: pdf ? [{ inlineData: { mimeType: "application/pdf", data: pdf } }, { text: prompt }] : prompt,
      config: {
        systemInstruction: system,
        // Includes the model's thinking, so leave plenty of room.
        maxOutputTokens: 16_000,
        thinkingConfig: { thinkingLevel: THINKING[effort] },
        responseMimeType: "application/json",
        responseJsonSchema: z.toJSONSchema(schema),
      },
    })
    .catch((error: unknown) => {
      // A wrong API key comes back as 400, not 401.
      if (error instanceof ApiError && error.message.includes("API_KEY_INVALID")) throw new AiError("setup", error);
      throw aiErrorFor(error instanceof ApiError ? error.status : undefined, error);
    });

  const finish = response.candidates?.[0]?.finishReason;
  if (!finish || (finish !== FinishReason.STOP && finish !== FinishReason.MAX_TOKENS)) throw new AiError("declined", finish ?? response.promptFeedback?.blockReason);
  try {
    return schema.parse(JSON.parse(response.text ?? ""));
  } catch {
    throw new AiError("incomplete", finish);
  }
}
