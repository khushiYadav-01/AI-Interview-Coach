"use client";

import { useEffect, useRef, useState } from "react";
import { messageOf, post } from "@/lib/api";
import { useCamera } from "@/lib/camera";
import { clearDraft } from "@/lib/draft";
import { langOf } from "@/lib/interview";
import { recordingOf } from "@/lib/recording";
import { answerScore } from "@/lib/scores";
import { newTurn, type Interview } from "@/lib/session";
import { stopReading } from "@/lib/voice";
import { AnswerForm } from "./AnswerForm";
import { FeedbackDetails } from "./FeedbackDetails";
import { FillerWords } from "./FillerWords";
import { RateScore } from "./RateScore";
import { ReportView } from "./ReportView";
import { SpokenQuestion } from "./SpokenQuestion";
import { VideoCall, WaitingRoom } from "./VideoCall";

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
  // Someone who opens the page to answer a question joins the call first.
  const [joined, setJoined] = useState(Boolean(demo) || Boolean(initial.turns.at(-1)?.answer));
  const [speaking, setSpeaking] = useState(false);
  const [listening, setListening] = useState(false);
  const camera = useCamera();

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

  // Fetch her voice for the next question ahead of time: in the waiting room, or while the person reads the feedback.
  const soon = coding || report ? null : !joined ? { index, text: turn.question } : latest.next && { index: turns.length, text: latest.next.question };
  const soonIndex = soon?.index;
  const soonText = soon?.text;
  useEffect(() => {
    if (soonIndex !== undefined && soonText) void recordingOf({ interviewId: id, index: soonIndex, text: soonText });
  }, [id, soonIndex, soonText]);

  if (report) return <ReportView headingRef={heading} role={role} turns={turns} report={report} coding={coding} lang={lang} again={demo ? "Start your own interview" : "Practise again"} />;

  if (!joined)
    return (
      <WaitingRoom
        camera={camera}
        role={role}
        count={count}
        index={index}
        onJoin={() => {
          setJoined(true);
          window.scrollTo(0, 0);
        }}
      />
    );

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
    // The call is over.
    camera.turnOff();
    window.scrollTo(0, 0);
  }

  function submit(answer: string) {
    stopReading();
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
    <div className="split call">
      <div className="room">
        <VideoCall mood={busy ? "thinking" : speaking ? "speaking" : listening ? "listening" : "waiting"} status={!answering && !busy ? "Reviewing with you" : undefined} camera={camera} />
        <div className="steps" role="img" aria-label={`Question ${index + 1} of ${count}`}>
          {Array.from({ length: count }, (_, i) => (
            <i key={i} className={i <= index ? "on" : undefined} />
          ))}
        </div>
        <p className="kicker">
          Question {index + 1} of {count}: {turn.focus}
          {turn.followUp && " (follow-up)"}
        </p>
        {coding ? (
          <h1 ref={answering ? heading : undefined} lang={lang} tabIndex={-1} className="q problem">
            {turn.question}
          </h1>
        ) : (
          <SpokenQuestion key={index} interviewId={id} index={index} text={turn.question} language={language} lang={lang} fresh={!turn.answer} headingRef={answering ? heading : undefined} onSpeaking={setSpeaking} />
        )}
      </div>
      {answering ? (
        <AnswerForm key={`${index}-${view}`} interviewId={id} index={index} initial={demo ? demo.turns[index].answer : turn.answer} language={language} coding={coding} locked={Boolean(demo)} busy={busy} error={errorLine} onSubmit={submit} onListening={setListening} />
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
