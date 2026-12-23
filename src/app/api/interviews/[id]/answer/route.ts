import { AnswerRequest, LastTurnSchema, TurnSchema } from "@/lib/schemas";
import { answerScore } from "@/lib/scores";
import { newTurn, type Interview, type Turn } from "@/lib/session";
import { askAi } from "@/server/ai";
import { PublicError } from "@/server/errors";
import { handle } from "@/server/handle";
import { countedCall, loadInterview, saveOrReuse, toInterview } from "@/server/interviews";
import { answerEffort, systemPrompt, turnPrompt } from "@/server/prompts";

/** Seconds the host lets this run. The AI can be slow, and may be asked twice. */
export const maxDuration = 180;

/** Scores an answer to the current question, or to the one the AI has lined up next. */
export async function POST(request: Request, { params }: RouteContext<"/api/interviews/[id]/answer">) {
  return handle(request, AnswerRequest, async ({ index, answer }, userId): Promise<Interview> => {
    const row = await loadInterview((await params).id);
    if (!row) throw new PublicError(404, "This interview no longer exists.");

    const upcoming = row.turns.at(-1)?.next;
    const turns = index === row.turns.length && upcoming ? [...row.turns, newTurn(upcoming)] : row.turns;
    if (row.report || index !== turns.length - 1) throw new PublicError(409, "This question was already answered. Reload the page to continue.");

    const before = turns[index];
    // The same answer again means the first reply was lost on the way, so send it again instead of scoring twice.
    if (before.feedback && before.answer === answer) return toInterview(row);
    const current: Turn = { ...before, answer, fair: undefined, firstScore: before.firstScore ?? (before.feedback && answerScore(before.feedback)) };
    const transcript = [...turns.slice(0, -1), current];
    const isLast = transcript.length === row.setup.count;

    const ask = { system: systemPrompt(row.setup), prompt: turnPrompt(row.setup, transcript, isLast), effort: answerEffort(row.setup) } as const;
    const result = await countedCall(userId, async () => (isLast ? { ...(await askAi({ ...ask, schema: LastTurnSchema })), next: null } : askAi({ ...ask, schema: TurnSchema })));
    const saved = await saveOrReuse(row, { turns: [...turns.slice(0, -1), { ...current, ...result }] }, (newer) => newer.turns[index]?.answer === answer && Boolean(newer.turns[index].feedback));
    return toInterview(saved);
  });
}
