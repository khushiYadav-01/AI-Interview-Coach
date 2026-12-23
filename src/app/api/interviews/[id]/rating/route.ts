import { RatingRequest } from "@/lib/schemas";
import type { Interview } from "@/lib/session";
import { PublicError } from "@/server/errors";
import { handle } from "@/server/handle";
import { loadInterview, saveOrReuse, toInterview } from "@/server/interviews";

/** Saves whether the person thought a score was fair. */
export async function POST(request: Request, { params }: RouteContext<"/api/interviews/[id]/rating">) {
  return handle(request, RatingRequest, async ({ index, fair }, userId): Promise<Interview> => {
    const row = await loadInterview((await params).id);
    if (!row || row.user_id !== userId) throw new PublicError(404, "This interview no longer exists.");
    if (!row.turns[index]?.feedback) throw new PublicError(409, "This answer has no score yet.");
    return toInterview(await saveOrReuse(row, { turns: row.turns.map((turn, i) => (i === index ? { ...turn, fair } : turn)) }, (newer) => newer.turns[index]?.fair === fair));
  });
}
