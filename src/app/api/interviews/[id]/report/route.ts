import { z } from "zod";
import { ReportSchema } from "@/lib/schemas";
import type { Interview } from "@/lib/session";
import { askAi } from "@/server/ai";
import { PublicError } from "@/server/errors";
import { handle } from "@/server/handle";
import { countedCall, loadInterview, saveOrReuse, toInterview } from "@/server/interviews";
import { reportPrompt, systemPrompt } from "@/server/prompts";

/** Seconds the host lets this run. The AI can be slow, and may be asked twice. */
export const maxDuration = 180;

export async function POST(request: Request, { params }: RouteContext<"/api/interviews/[id]/report">) {
  return handle(request, z.object({}), async (_, userId): Promise<Interview> => {
    const row = await loadInterview((await params).id);
    if (!row) throw new PublicError(404, "This interview no longer exists.");
    if (row.report) return toInterview(row);
    if (row.turns.length !== row.setup.count || row.turns.some((turn) => !turn.feedback)) throw new PublicError(409, "Answer every question first.");

    const report = await countedCall(userId, () => askAi({ system: systemPrompt(row.setup), prompt: reportPrompt(row.turns), schema: ReportSchema, effort: "low" }));
    return toInterview(await saveOrReuse(row, { report }, (newer) => newer.report !== null));
  });
}
