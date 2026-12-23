import type { InterviewSetup } from "./interview";
import type { Feedback, NextQuestion, Question, Report } from "./schemas";

export type Turn = Question & {
  followUp: boolean;
  answer: string;
  feedback: Feedback | null;
  next: NextQuestion | null;
  /** Score of the first attempt, kept when the person tries the answer again. */
  firstScore: number | null;
  /** Whether the person thought the score was fair, if they said. */
  fair?: boolean;
};

/** What the browser gets. The resume and job description stay on the server. */
export type Interview = Pick<InterviewSetup, "role" | "type" | "language" | "count" | "liveFeedback"> & {
  id: string;
  turns: Turn[];
  report: Report | null;
};

export function newTurn(question: Question & { followUp?: boolean }): Turn {
  return {
    question: question.question,
    focus: question.focus,
    followUp: question.followUp ?? false,
    answer: "",
    feedback: null,
    next: null,
    firstScore: null,
  };
}
