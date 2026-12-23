import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { InterviewSetup } from "./interview";

/* Uses the browser's own speech features. Nothing goes through our server. */

type SpeechResults = ArrayLike<ArrayLike<{ transcript: string }>>;
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: SpeechResults }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  /** Ends after the last words are recognised. */
  stop(): void;
  /** Ends at once. */
  abort(): void;
};
type SpeechWindow = { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };

function recognizer() {
  const browser = window as unknown as SpeechWindow;
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}

const localeOf = (language: InterviewSetup["language"]) => (language === "Hindi" ? "hi-IN" : "en-IN");

/** Recognizers for Indian English garble Hindi words, so Hinglish speech uses the Hindi one, which also knows common English words. */
const speechLocaleOf = (language: InterviewSetup["language"]) => (language === "English" ? "en-IN" : "hi-IN");

/** Joins what was heard. Chrome on Android repeats earlier words in each new piece, so a piece that continues the last one replaces it. */
export function joinHeard(pieces: string[]): string {
  const kept: string[] = [];
  for (const piece of pieces.map((text) => text.trim()).filter(Boolean)) {
    const last = kept.at(-1);
    if (last && piece.toLowerCase().startsWith(last.toLowerCase())) kept.pop();
    kept.push(piece);
  }
  return kept.join(" ");
}

/** The microphone turns off by itself after this long without a word. */
const SILENCE_MS = 60_000;
/** How long to wait for the last words after someone stops speaking. */
const LAST_WORDS_MS = 1_500;

const neverChanges = () => () => {};
/** False on the server and in browsers without the feature, so its button is simply not shown. */
const useSupport = (check: () => boolean) => useSyncExternalStore(neverChanges, check, () => false);

const MIC_ERRORS: Record<string, string> = {
  "not-allowed": "The microphone is blocked. Allow it in your browser's site settings, or type your answer.",
  "audio-capture": "No microphone was found. Connect one, or type your answer.",
  network: "Speech recognition could not be reached. Check your connection, or type your answer.",
};

/** Turns speech into text. `onText` gets everything heard since `start`. */
export function useDictation(language: InterviewSetup["language"], onText: (text: string) => void) {
  const supported = useSupport(() => Boolean(recognizer()));
  const active = useRef<Recognition | null>(null);
  const ending = useRef<(() => void) | null>(null);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stop = useCallback(() => {
    active.current?.abort();
    active.current = null;
    setListening(false);
    ending.current?.();
    ending.current = null;
  }, []);
  // Never leave the microphone on after the form is gone.
  useEffect(() => stop, [stop]);

  /** Stops listening once the last words are in. */
  function finish(): Promise<void> {
    const recognition = active.current;
    if (!recognition) return Promise.resolve();
    return new Promise((resolve) => {
      ending.current = resolve;
      recognition.stop();
      setTimeout(() => {
        if (active.current === recognition) stop();
      }, LAST_WORDS_MS);
    });
  }

  function start() {
    // Otherwise the microphone could hear the question being read out.
    window.speechSynthesis?.cancel();
    const Recognizer = recognizer();
    if (!Recognizer) return;
    const recognition = new Recognizer();
    recognition.lang = speechLocaleOf(language);
    recognition.continuous = true;
    recognition.interimResults = true;
    // Browsers end recognition after a short pause. People stop to think, so start it again and keep the earlier words.
    let earlier = "";
    let latest = "";
    let lastHeard = Date.now();
    let failed = false;
    // A stopped recognizer can still send late events, so ignore all but the current one.
    const current = () => active.current === recognition;
    recognition.onresult = ({ results }) => {
      if (!current()) return;
      lastHeard = Date.now();
      latest = joinHeard([earlier, joinHeard(Array.from(results, (result) => result[0].transcript))]);
      onText(latest);
    };
    recognition.onerror = ({ error: code }) => {
      if (!current() || code === "no-speech") return;
      failed = true;
      if (code !== "aborted") setError(MIC_ERRORS[code] ?? "Speech recognition stopped. Try again, or type your answer.");
    };
    recognition.onend = () => {
      if (!current()) return;
      if (ending.current || failed || Date.now() - lastHeard > SILENCE_MS) return stop();
      earlier = latest;
      setTimeout(() => {
        if (!current()) return;
        try {
          recognition.start();
        } catch {
          stop();
        }
      }, 200);
    };
    active.current = recognition;
    setError(null);
    setListening(true);
    recognition.start();
  }

  return { supported, listening, error, start, finish };
}

/** Reads text aloud. */
export function useSpeech(language: InterviewSetup["language"]) {
  const supported = useSupport(() => "speechSynthesis" in window);
  const [speaking, setSpeaking] = useState(false);

  const stop = useCallback(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);
  useEffect(() => stop, [stop]);

  function speak(text: string) {
    stop();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = localeOf(language);
    utterance.onend = utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  return { supported, speaking, speak, stop };
}
