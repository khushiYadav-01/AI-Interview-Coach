import { QuestionSchema, StartRequest } from "@/lib/schemas";
import { newTurn } from "@/lib/session";
import { askAi } from "@/server/ai";
import { handle } from "@/server/handle";
import { countedCall, createInterview } from "@/server/interviews";
import { startPrompt, systemPrompt } from "@/server/prompts";

/** Seconds the host lets this run. The AI can be slow, and may be asked twice. */
export const maxDuration = 180;

/** Starts an interview: asks the AI for the opening question and saves it. */
export async function POST(request: Request) {
  return handle(request, StartRequest, async ({ setup }, userId) => {
    const question = await countedCall(userId, () => askAi({ system: systemPrompt(setup), prompt: startPrompt(setup), schema: QuestionSchema, effort: "low" }));
    return { id: await createInterview(userId, setup, [newTurn(question)]) };
  });
}
