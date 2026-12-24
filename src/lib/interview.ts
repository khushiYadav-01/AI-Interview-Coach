import type { Skill } from "./scores";

export const ROLES = ["Software engineer", "Product manager", "Data analyst", "Marketing manager"] as const;
export const LEVELS = ["Intern", "Entry level", "Mid level", "Senior"] as const;
export const TYPES = ["Mixed", "Behavioural", "Technical", "Coding", "Case study"] as const;
export const COUNTS = [3, 5, 8] as const;

export const LANGUAGES = ["English", "Hinglish", "Hindi"] as const;
/** For screen readers, which pick a voice by it. Hinglish is in Roman script, so it stays with the page. */
export const langOf = (language: (typeof LANGUAGES)[number]) => (language === "Hindi" ? "hi" : undefined);
/** The name of the AI interviewer on the call. */
export const INTERVIEWER = "Meera";

export const STYLES = ["Friendly", "Strict", "HR"] as const;

/** Longest resume or job description, in characters. */
export const MAX_PASTE = 12_000;

export type InterviewSetup = {
  role: string;
  level: (typeof LEVELS)[number];
  type: (typeof TYPES)[number];
  count: (typeof COUNTS)[number];
  company: string;
  language: (typeof LANGUAGES)[number];
  /** How the interviewer behaves. */
  style: (typeof STYLES)[number];
  /** The skill to practise more, or null for an even mix. */
  focus: Skill | null;
  jobDescription: string;
  resume: string;
  /** true: feedback after every answer. false: only in the final report. */
  liveFeedback: boolean;
};

export const DEFAULT_SETUP: InterviewSetup = {
  role: "Software engineer",
  level: "Entry level",
  type: "Mixed",
  count: 5,
  company: "",
  language: "English",
  style: "Friendly",
  focus: null,
  jobDescription: "",
  resume: "",
  liveFeedback: true,
};

/** One-click starting points for first-time job seekers. */
export const QUICK_STARTS: { name: string; setup: Partial<InterviewSetup> }[] = [
  { name: "Campus HR round", setup: { role: "Graduate trainee", level: "Entry level", type: "Behavioural", count: 5, language: "Hinglish", style: "HR", focus: null } },
  { name: "First tech job", setup: { role: "Software engineer", level: "Entry level", type: "Technical", count: 5, language: "Hinglish", style: "Friendly", focus: null } },
  { name: "Coding warm-up", setup: { role: "Software engineer", level: "Entry level", type: "Coding", count: 3, language: "Hinglish", style: "Friendly", focus: null } },
];
