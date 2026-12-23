import Link from "next/link";
import type { Ref } from "react";
import type { Report } from "@/lib/schemas";
import { SKILLS, answerScore, average, type Skill } from "@/lib/scores";
import type { Turn } from "@/lib/session";
import { BulletList } from "./BulletList";
import { FeedbackDetails } from "./FeedbackDetails";
import { FillerWords } from "./FillerWords";
import { ScoreBars } from "./ScoreBars";

type Props = {
  role: string;
  turns: Turn[];
  report: Report;
  coding: boolean;
  /** Language the AI wrote in, when it is not the page's. */
  lang?: string;
  /** Label of the link back to the start. */
  again: string;
  headingRef: Ref<HTMLHeadingElement>;
};

export function ReportView({ role, turns, report, coding, lang, again, headingRef }: Props) {
  const scored = turns.flatMap((turn) => (turn.feedback ? [{ ...turn, feedback: turn.feedback }] : []));
  const bySkill = Object.fromEntries(SKILLS.map((skill) => [skill, average(scored.map((t) => t.feedback[skill]))])) as Record<Skill, number>;
  return (
    <>
      <div className="split">
        <div className="green pad stack">
          <h1 ref={headingRef} tabIndex={-1}>
            {role} interview report
          </h1>
          <p className="big">
            {average(scored.map((t) => answerScore(t.feedback))).toFixed(1)} <small>out of 5</small>
          </p>
          <p className="lead" lang={lang}>{report.summary}</p>
          <Link className="btn" href="/">
            {again}
          </Link>
        </div>
        <div className="pad stack">
          <h2>Average by skill</h2>
          <ScoreBars scores={bySkill} />
          <div>
            <h3>Work on these first</h3>
            <BulletList items={report.priorities} lang={lang} />
          </div>
        </div>
      </div>
      <div className="pad">
        <div className="wide stack">
          <div className="cols">
            {report.strengths.length > 0 && (
              <div>
                <h2>What is working</h2>
                <BulletList items={report.strengths} lang={lang} />
              </div>
            )}
            <div>
              <h2>Practice before next time</h2>
              <BulletList items={report.practice} lang={lang} />
            </div>
          </div>
          {!coding && <FillerWords text={scored.map((t) => t.answer).join("\n")} />}
          <h2>Answer by answer</h2>
          <div>
            {scored.map((turn, i) => (
              <details className="turn" key={i}>
                <summary>
                  {answerScore(turn.feedback).toFixed(1)}&ensp;<span lang={lang}>{turn.question}</span>
                </summary>
                <div className="stack">
                  <div>
                    <h3>{coding ? "Your code" : "What you said"}</h3>
                    <p className={coding ? "pre code" : "pre"}>{turn.answer}</p>
                  </div>
                  <FeedbackDetails feedback={turn.feedback} coding={coding} lang={lang} />
                </div>
              </details>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
