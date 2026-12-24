"use client";

import { useEffect, useEffectEvent, useState, type Ref } from "react";
import type { InterviewSetup } from "@/lib/interview";
import { saidSoFar, setAutoRead, useAutoRead, useSpeech, wasHeard } from "@/lib/voice";

type Props = {
  interviewId: string;
  index: number;
  text: string;
  language: InterviewSetup["language"];
  lang?: string;
  /** Not answered yet, so read it out as an interviewer would. */
  fresh: boolean;
  headingRef?: Ref<HTMLHeadingElement>;
  onSpeaking: (speaking: boolean) => void;
};

/** A question that is read out while its words appear. Afterwards the text stays and can be heard again. */
export function SpokenQuestion({ interviewId, index, text, language, lang, fresh, headingRef, onSpeaking }: Props) {
  const autoRead = useAutoRead();
  // Each question is read out by itself only once.
  const id = `${interviewId}:${index}`;
  const question = { interviewId, index, text };
  // Browsers stay silent until the person has clicked something, for example right after a reload.
  const [auto] = useState(() => fresh && autoRead && !wasHeard(id) && typeof window !== "undefined" && navigator.userActivation?.hasBeenActive === true);
  const { supported, speaking, position, speak, stop } = useSpeech(language, auto);

  const readOut = useEffectEvent(() => {
    if (auto && !wasHeard(id)) void speak(question, id);
    // Next.js keeps this page after leaving it. Coming back, show the text even if the voice was cut off.
    else if (position !== null) stop();
  });
  useEffect(() => readOut(), []);

  useEffect(() => {
    onSpeaking(speaking);
    return () => onSpeaking(false);
  }, [speaking, onSpeaking]);

  const said = position === null ? text.length : saidSoFar(text, position);

  return (
    <>
      <h1 ref={headingRef} lang={lang} tabIndex={-1} className="q">
        {text.slice(0, said)}
        {said < text.length && <span className="unsaid">{text.slice(said)}</span>}
      </h1>
      {supported && (
        <div className="row hear">
          <button type="button" className="btn" onClick={() => (speaking ? stop() : void speak(question))}>
            {speaking ? "Stop" : "Hear it again"}
          </button>
          <button
            type="button"
            className="btn"
            aria-pressed={autoRead}
            onClick={() => {
              if (autoRead) stop();
              setAutoRead(!autoRead);
            }}
          >
            Read aloud: {autoRead ? "on" : "off"}
          </button>
        </div>
      )}
    </>
  );
}
