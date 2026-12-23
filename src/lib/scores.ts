import type { Feedback } from "./schemas";

export const SKILLS = ["clarity", "structure", "depth", "relevance"] as const;
export type Skill = (typeof SKILLS)[number];

export function average(values: number[]): number {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

/** One answer's score: the plain average of its four skills. */
export function answerScore(feedback: Feedback): number {
  return average(SKILLS.map((skill) => feedback[skill]));
}
