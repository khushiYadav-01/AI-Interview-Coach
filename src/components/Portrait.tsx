import type { ReactNode } from "react";
import { INTERVIEWER } from "@/lib/interview";
import { Interviewer, type Mood } from "./Interviewer";

/** The interviewer's picture, with her name and what she is doing. */
export function Portrait({ mood, status, children }: { mood: Mood; status: string; children?: ReactNode }) {
  return (
    <div className="video">
      <Interviewer mood={mood} />
      <p className="nameplate">
        <b>{INTERVIEWER}</b> AI interviewer
        <span className={mood === "speaking" || mood === "listening" ? "on" : undefined}>{status}</span>
      </p>
      {children}
    </div>
  );
}
