import "server-only";
import type { z } from "zod";
import { AiError, PublicError } from "./errors";
import { getUserId } from "./supabase";

const fail = (status: number, error: string) => Response.json({ error }, { status });

/** Says what went wrong without the message, which could contain someone's resume or answers. */
function logLine(error: unknown): string {
  const cause = error instanceof AiError ? error.cause : error;
  const status = (cause as { status?: unknown } | undefined)?.status;
  return [error instanceof AiError && `AI ${error.kind}`, cause instanceof Error ? cause.constructor.name : typeof cause === "string" && cause, status].filter(Boolean).join(", ");
}

/** Shared by all routes: check who is asking and what they sent, run the work, turn failures into messages a person can act on. */
export async function handle<S extends z.ZodType>(
  request: Request,
  schema: S,
  work: (input: z.infer<S>, userId: string) => Promise<unknown>,
): Promise<Response> {
  try {
    const userId = await getUserId();
    if (!userId) return fail(401, "Your sign-in has ended. Go back to start and sign in again.");
    const input = schema.safeParse(await request.json().catch(() => null));
    if (!input.success) return fail(400, "Something in the interview is missing or too long. Shorten it and try again.");
    return Response.json(await work(input.data, userId));
  } catch (error) {
    if (error instanceof AiError || !(error instanceof PublicError)) console.error("Request failed:", logLine(error));
    if (error instanceof PublicError) return fail(error.status, error.message);
    return fail(500, "Your interviews could not be reached. Try again in a moment.");
  }
}
