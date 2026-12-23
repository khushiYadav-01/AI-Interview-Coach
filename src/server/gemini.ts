import "server-only";
import { readFileSync } from "node:fs";
import { ApiError, FinishReason, GoogleGenAI, ThinkingLevel } from "@google/genai";
import { z } from "zod";
import type { AiRequest } from "./ai";
import { AiError, aiErrorFor } from "./errors";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.8-flash";
const THINKING = { low: ThinkingLevel.LOW, medium: ThinkingLevel.MEDIUM };

let client: GoogleGenAI | undefined;

/** Signs in to Vertex AI with a Google service account: a file path, or the file's contents where there are no files, such as Vercel. */
function connect(): GoogleGenAI {
  const { GOOGLE_CREDENTIALS_JSON, GOOGLE_APPLICATION_CREDENTIALS = "", GOOGLE_CLOUD_LOCATION } = process.env;
  try {
    const credentials = JSON.parse(GOOGLE_CREDENTIALS_JSON || readFileSync(/* turbopackIgnore: true */ GOOGLE_APPLICATION_CREDENTIALS, "utf8"));
    return new GoogleGenAI({
      vertexai: true,
      project: credentials.project_id,
      location: GOOGLE_CLOUD_LOCATION || "global",
      googleAuthOptions: { credentials },
      httpOptions: { timeout: 40_000, retryOptions: { attempts: 2 } },
    });
  } catch {
    // Do not pass the error on: a JSON error can quote part of the key.
    throw new AiError("setup", "Google credentials are missing or unreadable");
  }
}

export async function askGemini<S extends z.ZodType>({ system, prompt, schema, effort }: AiRequest<S>): Promise<z.infer<S>> {
  // Created on first use, so the app builds without credentials.
  client ??= connect();
  const response = await client.models
    .generateContent({
      model: MODEL,
      contents: prompt,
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
