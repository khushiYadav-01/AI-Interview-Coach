import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import type { AiRequest } from "./ai";
import { AiError, aiErrorFor } from "./errors";

const MODEL = "claude-opus-5-5";

let client: Anthropic | undefined;

export async function askClaude<S extends z.ZodType>({ system, prompt, pdf, schema, effort }: AiRequest<S>): Promise<z.infer<S>> {
  // Created on first use, so the app builds without a key. The key comes from ANTHROPIC_API_KEY.
  client ??= new Anthropic({ timeout: 40_000, maxRetries: 1 });
  const response = await client.beta.messages
    .parse({
      model: MODEL,
      max_tokens: 16_000,
      system,
      messages: [{ role: "user", content: pdf ? [{ type: "document", source: { type: "base64", media_type: "application/pdf", data: pdf } }, { type: "text", text: prompt }] : prompt }],
      output_config: { effort, format: betaZodOutputFormat(schema) },
      // If a safety filter declines by mistake, the API retries on another model.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    })
    .catch((error: unknown) => {
      if (error instanceof Anthropic.CredentialsError) throw new AiError("setup", error);
      if (error instanceof Anthropic.APIError) throw aiErrorFor(error.status, error);
      // Not an HTTP error: the reply arrived but did not match the schema.
      throw new AiError("incomplete", error);
    });
  if (response.stop_reason === "refusal") throw new AiError("declined");
  if (response.parsed_output == null) throw new AiError("incomplete", response.stop_reason);
  return response.parsed_output;
}
