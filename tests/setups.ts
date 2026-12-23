import type { InterviewSetup } from "@/lib/interview";

export const questionTestSetups: { change: Partial<InterviewSetup>; inSystem?: RegExp; inQuestion?: RegExp }[] = [
  { change: { language: "Hinglish" }, inSystem: /Hindi in Roman script/ },
  { change: { language: "Hindi" }, inSystem: /Devanagari/ },
  { change: { style: "Strict" }, inSystem: /demanding interviewer/ },
  { change: { style: "HR" }, inSystem: /HR interviewer/ },
  { change: { company: "Zomato" }, inSystem: /Company: Zomato\./, inQuestion: /company's field/ },
  { change: { focus: "depth" }, inQuestion: /wants to practise depth/ },
  { change: { type: "Coding" }, inQuestion: /small coding problem/ },
];
