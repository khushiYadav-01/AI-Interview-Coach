import { MIN_RESUME_LETTERS, ResumeScanRequest, ResumeTextSchema, lettersIn } from "@/lib/schemas";
import { askAi } from "@/server/ai";
import { PublicError } from "@/server/errors";
import { handle } from "@/server/handle";
import { countedCall } from "@/server/interviews";
import { RESUME_SYSTEM } from "@/server/prompts";

/** Seconds the host lets this run. */
export const maxDuration = 120;

/** Reads the text of a scanned resume with the AI. The file is not saved. */
export async function POST(request: Request) {
  return handle(request, ResumeScanRequest, async ({ pdf }, userId) => {
    const { text } = await countedCall(userId, () => askAi({ system: RESUME_SYSTEM, prompt: "Copy out the text of this resume.", pdf, schema: ResumeTextSchema, effort: "low" }));
    if (lettersIn(text) < MIN_RESUME_LETTERS) throw new PublicError(422, "No resume could be read in this file. Try a sharper, straighter scan.");
    return { text };
  });
}
