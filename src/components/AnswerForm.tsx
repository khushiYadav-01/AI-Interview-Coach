"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { readDraft, saveDraft } from "@/lib/draft";
import type { InterviewSetup } from "@/lib/interview";
import { useDictation } from "@/lib/voice";

const MAX_ANSWER = 8000;
const neverChanges = () => () => {};

type Props = {
  interviewId: string;
  index: number;
  initial: string;
  language: InterviewSetup["language"];
  coding: boolean;
  /** The demo shows a written answer that cannot be changed, because its feedback is already written. */
  locked: boolean;
  busy: boolean;
  error: ReactNode;
  onSubmit: (answer: string) => void;
  onListening: (listening: boolean) => void;
};

export function AnswerForm({ interviewId, index, initial, language, coding, locked, busy, error, onSubmit, onListening }: Props) {
  // The server cannot see drafts, so it renders without one and the browser fills it in.
  const draft = useSyncExternalStore(neverChanges, () => readDraft(interviewId, index), () => null);
  const [typed, setTyped] = useState<string | null>(null);
  const answer = typed ?? draft ?? initial;
  const [empty, setEmpty] = useState(false);
  const [seconds, setSeconds] = useState(0);

  const beforeSpeech = useRef("");
  const latest = useRef("");
  const voice = useDictation(language, (heard) => change([beforeSpeech.current, heard].filter(Boolean).join(" ")));
  const canSpeak = voice.supported && !coding && !locked;
  const { listening } = voice;
  useEffect(() => {
    onListening(listening);
    return () => onListening(false);
  }, [listening, onListening]);

  useEffect(() => {
    if (busy || locked) return;
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [busy, locked]);

  const words = answer.match(/\S+/g)?.length ?? 0;

  function change(text: string) {
    const kept = text.slice(0, MAX_ANSWER);
    latest.current = kept;
    setTyped(kept);
    saveDraft(interviewId, index, kept);
    setEmpty(false);
  }

  function toggleVoice() {
    if (voice.listening) return void voice.finish();
    beforeSpeech.current = answer.trim();
    voice.start();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    let text = answer.trim();
    if (voice.listening) {
      latest.current = answer;
      await voice.finish();
      text = latest.current.trim();
    }
    setEmpty(!text);
    if (text) onSubmit(text);
  }

  return (
    <form className="pad stack" onSubmit={(event) => void handleSubmit(event)}>
      <div>
        <label htmlFor="answer">{locked ? "Sample answer" : "Your answer"}</label>
        <textarea
          id="answer"
          className={coding ? "code" : undefined}
          rows={coding ? 12 : 6}
          maxLength={MAX_ANSWER}
          spellCheck={!coding}
          {...(coding && { autoCapitalize: "off", autoCorrect: "off", autoComplete: "off" })}
          readOnly={busy || locked || voice.listening}
          value={answer}
          onChange={(e) => change(e.target.value)}
          placeholder={coding ? "Type your solution in any language. It is read, not run." : "Press Speak your answer and your words appear here. You can type instead."}
        />
      </div>
      {!locked && (
        <p className="soft">
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")} elapsed
          {coding ? "." : `, ${words} ${words === 1 ? "word" : "words"}. Aim for about a minute, 100 to 150 words, or up to two for a story.`}
        </p>
      )}
      {voice.listening && (
        <p role="status">
          <b className="wait">Listening</b>
        </p>
      )}
      {(empty || voice.error) && (
        <p className="err" role="alert">
          {empty ? "Write an answer first." : voice.error}
        </p>
      )}
      {error}
      <div className="row">
        {canSpeak && (
          <button type="button" className={answer ? "btn" : "btn go"} disabled={busy} onClick={toggleVoice}>
            {listening ? "Stop speaking" : "Speak your answer"}
          </button>
        )}
        <button type="submit" className={canSpeak && !answer ? "btn" : "btn go"} disabled={busy}>
          {busy ? <span className="wait">Reviewing your answer</span> : locked ? "See the feedback" : "Submit answer"}
        </button>
      </div>
      {canSpeak && <p className="soft">Speaking uses your browser&apos;s speech recognition, which may send audio to the browser&apos;s maker.</p>}
    </form>
  );
}
