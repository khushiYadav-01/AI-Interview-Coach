"use client";

import type { InterviewSetup } from "@/lib/interview";
import { useSpeech } from "@/lib/voice";

export function HearButton({ text, language }: { text: string; language: InterviewSetup["language"] }) {
  const { supported, speaking, speak, stop } = useSpeech(language);
  if (!supported) return null;
  return (
    <button type="button" className="btn hear" onClick={() => (speaking ? stop() : speak(text))}>
      {speaking ? "Stop" : "Hear the question"}
    </button>
  );
}
