import "server-only";
import { cache } from "react";
import { z } from "zod";
import { DEFAULT_SETUP, type InterviewSetup } from "@/lib/interview";
import type { Report } from "@/lib/schemas";
import type { Interview, Turn } from "@/lib/session";
import { AiError, PublicError } from "./errors";
import { claimLocal, refundLocal, createLocal, deleteLocal, listLocal, loadLocal, saveLocal } from "./local-store";
import { adminClient, isLocal, userClient } from "./supabase";

export type InterviewRow = {
  id: string;
  user_id: string;
  setup: InterviewSetup;
  turns: Turn[];
  report: Report | null;
  version: number;
  created_at: string;
};

const COLUMNS = "id, user_id, setup, turns, report, version, created_at";

/** Reads a limit. 0 is a real value: it switches new AI calls off. */
function limitFrom(value: string | undefined, fallback: number): number {
  const limit = value?.trim() ? Number(value) : NaN;
  return Number.isInteger(limit) && limit >= 0 ? limit : fallback;
}
const DAILY_LIMIT = limitFrom(process.env.DAILY_CALL_LIMIT, 40);
const TOTAL_DAILY_LIMIT = limitFrom(process.env.TOTAL_DAILY_CALL_LIMIT, 200);

/** How many past interviews the start page shows. */
export const HISTORY_SIZE = 50;

export function toInterview({ id, setup, turns, report }: InterviewRow): Interview {
  return { id, role: setup.role, type: setup.type, language: setup.language, count: setup.count, liveFeedback: setup.liveFeedback, turns, report };
}

/** Interviews saved before an option existed get its default. */
const toRow = (data: InterviewRow): InterviewRow => ({ ...data, setup: { ...DEFAULT_SETUP, ...data.setup } });

/** The person's latest interviews, newest first. Row rules limit this to their own. */
export const listInterviews = cache(async (): Promise<InterviewRow[]> => {
  if (isLocal) return (await listLocal(HISTORY_SIZE)).map(toRow);
  const { data, error } = await (await userClient()).from("interviews").select(COLUMNS).order("created_at", { ascending: false }).limit(HISTORY_SIZE);
  if (error) throw error;
  return (data as InterviewRow[]).map(toRow);
});

export async function loadInterview(id: string): Promise<InterviewRow | null> {
  if (!z.uuid().safeParse(id).success) return null;
  if (isLocal) {
    const saved = await loadLocal(id);
    return saved && toRow(saved);
  }
  const { data, error } = await (await userClient()).from("interviews").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) throw error;
  return data && toRow(data as InterviewRow);
}

export async function deleteInterview(id: string): Promise<void> {
  if (isLocal) return deleteLocal(id);
  const { error } = await (await userClient()).from("interviews").delete().eq("id", id);
  if (error) throw error;
}

export async function createInterview(userId: string, setup: InterviewSetup, turns: Turn[]): Promise<string> {
  if (isLocal) return createLocal({ user_id: userId, setup, turns });
  const { data, error } = await adminClient().from("interviews").insert({ user_id: userId, setup, turns }).select("id").single();
  if (error) throw error;
  return data.id as string;
}

/** Saves changes, or returns null when the interview was changed elsewhere since `row` was loaded. */
export async function saveInterview(row: InterviewRow, changes: Partial<Pick<InterviewRow, "turns" | "report">>): Promise<InterviewRow | null> {
  const { data, error } = isLocal ? { data: await saveLocal(row.id, row.version, changes), error: null } : await adminClient()
    .from("interviews")
    .update({ ...changes, version: row.version + 1 })
    .eq("id", row.id)
    .eq("user_id", row.user_id)
    .eq("version", row.version)
    .select(COLUMNS)
    .maybeSingle();
  if (error) throw error;
  return data && toRow(data as InterviewRow);
}

/** Saves the AI's work. If another request changed the interview meanwhile, returns that version when it is just as good:
    after a dropped connection people send the same thing twice, and both may be running. */
export async function saveOrReuse(row: InterviewRow, changes: Parameters<typeof saveInterview>[1], isSame: (saved: InterviewRow) => boolean): Promise<InterviewRow> {
  const saved = await saveInterview(row, changes);
  if (saved) return saved;
  const newer = await loadInterview(row.id);
  if (newer && isSame(newer)) return newer;
  throw new PublicError(409, "This interview was changed in another tab. Reload the page to continue.");
}

/** Runs a request to the AI and counts it towards the daily limits. A request that got no reply is not counted. */
export async function countedCall<T>(userId: string, call: () => Promise<T>): Promise<T> {
  await claimAiCall(userId);
  try {
    return await call();
  } catch (error) {
    if (error instanceof AiError && ["setup", "busy", "unreachable"].includes(error.kind)) await refundAiCall(userId);
    throw error;
  }
}

/** Best effort: the person should see why the AI failed, not that the refund did. */
async function refundAiCall(userId: string): Promise<void> {
  if (isLocal) return refundLocal();
  const calls = () => adminClient().from("ai_calls");
  const { data } = await calls().select("id").eq("user_id", userId).order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (data) await calls().delete().eq("id", data.id);
}

async function claimAiCall(userId: string): Promise<void> {
  const { data, error } = isLocal ? { data: await claimLocal(DAILY_LIMIT), error: null } : await adminClient().rpc("claim_ai_call", { p_user_id: userId, p_limit: DAILY_LIMIT, p_total_limit: TOTAL_DAILY_LIMIT });
  if (error) throw error;
  if (data === "ok") return;
  const reason = data === "total_limit" ? "The app has reached its practice limit for today." : "You have reached today's practice limit.";
  throw new PublicError(429, `${reason} Your work is saved, so you can continue tomorrow.`);
}
