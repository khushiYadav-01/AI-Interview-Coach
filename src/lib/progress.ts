import type { Report } from "./schemas";
import { SKILLS, answerScore, average, type Skill } from "./scores";
import type { Turn } from "./session";

export type Scores = Record<Skill | "overall", number>;
export type ProgressPoint = { id: string; role: string; date: string; scores: Scores };

type Saved = { id: string; setup: { role: string }; turns: Turn[]; report: Report | null; created_at: string };

const RECENT = 3;

/** In India's time zone, because hosting servers run on UTC and would show the wrong day for part of it. */
export const formatDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" });

/** One point per finished interview, oldest first. Unfinished ones would compare unlike with unlike. */
export function toProgress(newestFirst: Saved[]): ProgressPoint[] {
  return newestFirst
    .filter((interview) => interview.report)
    .map(({ id, setup, turns, created_at }) => {
      const feedback = turns.flatMap((turn) => (turn.feedback ? [turn.feedback] : []));
      const bySkill = Object.fromEntries(SKILLS.map((skill) => [skill, average(feedback.map((f) => f[skill]))])) as Record<Skill, number>;
      return { id, role: setup.role, date: formatDate(created_at), scores: { ...bySkill, overall: average(feedback.map(answerScore)) } };
    })
    .reverse();
}

/** Skill averages over the latest few interviews, and the lowest one, or null when they are all level. */
export function recentSkills(points: ProgressPoint[]): { scores: Record<Skill, number>; used: number; weakest: Skill | null } {
  const recent = points.slice(-RECENT);
  const scores = Object.fromEntries(SKILLS.map((skill) => [skill, average(recent.map((p) => p.scores[skill]))])) as Record<Skill, number>;
  const lowest = [...SKILLS].sort((a, b) => scores[a] - scores[b])[0];
  const highest = Math.max(...SKILLS.map((skill) => scores[skill]));
  return { scores, used: recent.length, weakest: highest - scores[lowest] >= 0.1 ? lowest : null };
}
