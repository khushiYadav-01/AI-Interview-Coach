import "server-only";

/** A failure whose message is written for the person using the app. */
export class PublicError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const AI_FAILURES = {
  setup: [
    503,
    process.env.NODE_ENV === "production"
      ? "The AI is not available right now. Try again later."
      : "The AI is not set up correctly. Check the AI settings in .env.local, then restart the app.",
  ],
  busy: [429, "Too many requests right now. Wait a minute, then try again."],
  declined: [502, "The AI could not review that. Reword it and try again."],
  incomplete: [502, "The AI sent back an incomplete reply. Try again."],
  unreachable: [502, "The AI could not be reached. Try again in a moment."],
} as const;

/** The same few failures, whichever AI is in use. `cause` is for the log only. */
export class AiError extends PublicError {
  constructor(
    readonly kind: keyof typeof AI_FAILURES,
    cause?: unknown,
  ) {
    super(AI_FAILURES[kind][0], AI_FAILURES[kind][1]);
    this.cause = cause;
  }
}

/** Which failure an HTTP status from an AI service means. */
export function aiErrorFor(status: number | undefined, cause: unknown): AiError {
  if (status === 401 || status === 403 || status === 404) return new AiError("setup", cause);
  return new AiError(status === 429 ? "busy" : "unreachable", cause);
}
