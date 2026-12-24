import { z } from "zod";
import { COUNTS, LANGUAGES, LEVELS, MAX_PASTE, STYLES, TYPES } from "./interview";
import { SKILLS } from "./scores";

/* What the browser may send. Limits keep one request from running up a large bill. */
export const SetupSchema = z.object({
  role: z.string().trim().min(1).max(120),
  level: z.enum(LEVELS),
  type: z.enum(TYPES),
  count: z.literal(COUNTS),
  company: z.string().trim().max(80),
  language: z.enum(LANGUAGES),
  style: z.enum(STYLES),
  focus: z.enum(SKILLS).nullable(),
  jobDescription: z.string().max(MAX_PASTE),
  resume: z.string().max(MAX_PASTE),
  liveFeedback: z.boolean(),
});

/* What the AI must send back. The API enforces these shapes, and the server checks them again. */
const Score = z.literal([1, 2, 3, 4, 5]);

export const QuestionSchema = z.object({
  question: z.string(),
  focus: z.string().describe("The skill tested, in 2 to 4 words"),
});

export const FeedbackSchema = z.object({
  good: z.array(z.string()),
  improve: z.array(z.string()),
  stronger: z.string(),
  clarity: Score,
  structure: Score,
  depth: Score,
  relevance: Score,
});

export const NextQuestionSchema = QuestionSchema.extend({ followUp: z.boolean() });

export const TurnSchema = z.object({ feedback: FeedbackSchema, next: NextQuestionSchema });
export const LastTurnSchema = z.object({ feedback: FeedbackSchema });

export const ReportSchema = z.object({
  summary: z.string(),
  strengths: z.array(z.string()),
  priorities: z.array(z.string()),
  practice: z.array(z.string()),
});

export const StartRequest = z.object({ setup: SetupSchema });
export const AnswerRequest = z.object({
  /** Which question this answers, counted from 0. */
  index: z.number().int().min(0).max(20),
  answer: z.string().trim().min(1).max(8_000),
});

export const SpeechRequest = AnswerRequest.pick({ index: true });

/** Fewer letters than this is an empty page, not a resume. */
export const MIN_RESUME_LETTERS = 40;
export const lettersIn = (text: string) => text.match(/\p{L}/gu)?.length ?? 0;

/** Some hosts, such as Vercel, refuse requests over 4.5 MB, and base64 adds a third to a file. */
export const MAX_SCAN_BYTES = 3 * 1024 * 1024;
export const ResumeScanRequest = z.object({ pdf: z.base64().min(1).max(Math.ceil(MAX_SCAN_BYTES / 3) * 4) });
export const ResumeTextSchema = z.object({ text: z.string() });

export const RatingRequest = z.object({ index: z.number().int().min(0).max(20), fair: z.boolean() });

export type Question = z.infer<typeof QuestionSchema>;
export type NextQuestion = z.infer<typeof NextQuestionSchema>;
export type Feedback = z.infer<typeof FeedbackSchema>;
export type Report = z.infer<typeof ReportSchema>;
