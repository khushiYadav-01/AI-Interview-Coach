"use client";

import { useEffect, useRef, useState } from "react";
import { messageOf, post } from "@/lib/api";
import { clearDraft } from "@/lib/draft";
import { langOf } from "@/lib/interview";
import { answerScore } from "@/lib/scores";
import { newTurn, type Interview } from "@/lib/session";
import { AnswerForm } from "./AnswerForm";
import { FeedbackDetails } from "./FeedbackDetails";
import { FillerWords } from "./FillerWords";
import { HearButton } from "./HearButton";
import { RateScore } from "./RateScore";
import { ReportView } from "./ReportView";

type Props = {
  initial: Interview;
  /** A finished interview to replay instead of calling the server. */
  demo?: Interview;
};

/** Everything after setup. The server owns the interview; this only tracks what is on screen. */
export function InterviewScreen({ initial, demo }: Props) {
  const [interview, setInterview] = useState(initial);
  const [view, setView] = useState<"latest" | "next" | "retry">("latest");
  const [task, setTask] = useState<"answer" | "report" | "rating" | null>(null);
  const busy = task !== null;
  const [error, setError] = useState<string | null>(null);

  const { id, role, type, language, count, liveFeedback, turns, report } = interview;
  const coding = type === "Coding";
  const lang = langOf(language);
  const latest = turns[turns.length - 1];
  // Without live feedback there is nothing to stop and read, so go straight to the next question.
  const upcoming = view === "next" || !liveFeedback ? latest.next : null;
  const turn = upcoming ? newTurn(upcoming) : latest;
  const index = upcoming ? turns.length : turns.length - 1;
  const answering = !turn.feedback || view === "retry";

  // When the screen changes, move to its heading: phones scroll to it and screen readers read it out.
  const heading = useRef<HTMLHeadingElement>(null);
  const screen = report ? "report" : `${index} ${answering}`;
  const shown = useRef(screen);
  useEffect(() => {
    if (shown.current === screen) return;
    shown.current = screen;
    heading.current?.focus();
  }, [screen]);

  if (report) return <ReportView headingRef={heading} role={role} turns={turns} report={report} coding={coding} lang={lang} again={demo ? "Start your own interview" : "Practise again"} />;

  async function run(name: NonNullable<typeof task>, work: () => Promise<void>) {
    setTask(name);
    setError(null);
    try {
      await work();
    } catch (reason) {
      setError(messageOf(reason));
    }
    setTask(null);
  }

  async function loadReport() {
    setInterview(demo ?? (await post<Interview>(`/api/interviews/${id}/report`, {})));
    window.scrollTo(0, 0);
  }

  function submit(answer: string) {
    void run("answer", async () => {
      const updated = demo ? { ...interview, turns: demo.turns.slice(0, index + 1) } : await post<Interview>(`/api/interviews/${id}/answer`, { index, answer });
      clearDraft(id, index);
      setInterview(updated);
      setView("latest");
      if (!liveFeedback && updated.turns.length === count) {
        setTask("report");
        await loadReport();
      }
    });
  }

  function rate(fair: boolean) {
    void run("rating", async () => setInterview(await post<Interview>(`/api/interviews/${id}/rating`, { index, fair })));
  }

  function show(next: typeof view) {
    setView(next);
    setError(null);
    window.scrollTo(0, 0);
  }

  const errorLine = error && (
    <p className="err" role="alert">
      {error}
    </p>
  );
  const reportButton = (
    <button type="button" className="btn go" disabled={busy} onClick={() => void run("report", loadReport)}>
      {task === "report" ? <span className="wait">Writing your report</span> : "See my report"}
    </button>
  );

  return (
    <div className="split">
      <div className="green pad">
        <div className="steps" role="img" aria-label={`Question ${index + 1} of ${count}`}>
          {Array.from({ length: count }, (_, i) => (
            <i key={i} className={i <= index ? "on" : undefined} />
          ))}
        </div>
        <p className="kicker">
          Question {index + 1} of {count}: {turn.focus}
          {turn.followUp && " (follow-up)"}
        </p>
        <h1 ref={answering ? heading : undefined} lang={lang} tabIndex={-1} className={coding ? "q problem" : "q"}>
          {turn.question}
        </h1>
        {!coding && <HearButton key={turn.question} text={turn.question} language={language} />}
      </div>
      {answering ? (
        <AnswerForm key={`${index}-${view}`} interviewId={id} index={index} initial={demo ? demo.turns[index].answer : turn.answer} language={language} coding={coding} locked={Boolean(demo)} busy={busy} error={errorLine} onSubmit={submit} />
      ) : !liveFeedback ? (
        <div className="pad stack">
          <h2 ref={heading} tabIndex={-1}>
            That was the last question
          </h2>
          {errorLine}
          {reportButton}
        </div>
      ) : (
        turn.feedback && (
          <div className="pad stack">
            <div className="row">
              <h2 ref={heading} tabIndex={-1}>
                Your answer scored {answerScore(turn.feedback).toFixed(1)} out of 5
              </h2>
              {turn.firstScore !== null && <span className="soft">First try: {turn.firstScore.toFixed(1)}</span>}
            </div>
            <FeedbackDetails feedback={turn.feedback} coding={coding} lang={lang} />
            {!coding && <FillerWords text={turn.answer} />}
            <details>
              <summary>What you said</summary>
              <p className={coding ? "pre code" : "pre"}>{turn.answer}</p>
            </details>
            {!demo && <RateScore fair={turn.fair} disabled={busy} onRate={rate} />}
            {errorLine}
            <div className="row">
              {turn.next ? (
                <button type="button" className="btn go" disabled={busy} onClick={() => show("next")}>
                  Next question
                </button>
              ) : (
                reportButton
              )}
              {!demo && (
                <button type="button" className="btn" disabled={busy} onClick={() => show("retry")}>
                  Try this answer again
                </button>
              )}
            </div>
          </div>
        )
      )}
    </div>
  );
}
