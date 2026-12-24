import { SpeechRequest } from "@/lib/schemas";
import { PublicError } from "@/server/errors";
import { speechFor } from "@/server/google";
import { handle } from "@/server/handle";
import { loadInterview } from "@/server/interviews";

/** The interviewer's voice for a question, or for the one the AI has lined up next. Takes no text, so it cannot be used to read out anything else. */
export async function POST(request: Request, { params }: RouteContext<"/api/interviews/[id]/speech">) {
  return handle(request, SpeechRequest, async ({ index }, userId) => {
    const row = await loadInterview((await params).id);
    if (!row || row.user_id !== userId) throw new PublicError(404, "This interview no longer exists.");
    const question = row.turns[index]?.question ?? (index === row.turns.length ? row.turns.at(-1)?.next?.question : undefined);
    if (!question) throw new PublicError(409, "There is no such question.");
    return { audio: await speechFor(question, row.setup.language) };
  });
}
