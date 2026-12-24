import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { InterviewSetup } from "./interview";
import { play, recordingOf, type Recording } from "./recording";

/* Listening uses the browser's own speech recognition. Nothing the person says goes through our server as sound. */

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

const beQuiet = new EventTarget();
/** Stops the question being read out, so the microphone does not hear it or because it was answered. */
export const stopReading = () => void beQuiet.dispatchEvent(new Event("quiet"));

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
    stopReading();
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

const AUTO_READ = "read-aloud";
const autoReadChanged = new Set<() => void>();
/** For browsers that block storage: the choice then lasts until the page is closed. */
let autoReadChoice: boolean | null = null;

function autoReadNow(): boolean {
  if (autoReadChoice !== null) return autoReadChoice;
  try {
    return localStorage.getItem(AUTO_READ) !== "off";
  } catch {
    return true;
  }
}

function onAutoReadChange(changed: () => void) {
  autoReadChanged.add(changed);
  return () => void autoReadChanged.delete(changed);
}

/** Whether new questions are read out by themselves. On unless the person turned it off. */
export const useAutoRead = () => useSyncExternalStore(onAutoReadChange, autoReadNow, () => true);

export function setAutoRead(on: boolean) {
  autoReadChoice = on;
  try {
    localStorage.setItem(AUTO_READ, on ? "on" : "off");
  } catch {
    // Storage is blocked, so only this page remembers it.
  }
  autoReadChanged.forEach((changed) => changed());
}

const heard = new Set<string>();
/** Whether this question was already read out since the page was opened. */
export const wasHeard = (id: string) => heard.has(id);

/** Splits text where a voice pauses. Chrome's online voices go silent after about 15 seconds of one long text. */
export function sentencesOf(text: string): { text: string; start: number }[] {
  return Array.from(text.matchAll(/\S[^]*?(?:[.?!।]+(?=\s|$)|$)/g), (match) => ({ text: match[0], start: match.index }));
}

/** How much of the text to show when the voice is at `position`: up to the end of that word. Nothing before it starts. */
export function saidSoFar(text: string, position: number): number {
  if (position < 0) return 0;
  const rest = text.slice(position).search(/\s/);
  return rest < 0 ? text.length : position + rest;
}

/** Prefers a woman's voice, to match the interviewer on screen, and a natural one if there is a choice. */
function voiceFor(locale: string): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices().filter((voice) => voice.lang.replace("_", "-") === locale && !/\b(ravi|hemant|prabhat|madhur|rishi)\b/i.test(voice.name));
  return voices.find((voice) => /natural/i.test(voice.name)) ?? voices[0] ?? null;
}

/** Roughly how fast voices speak. Used when a voice does not report each word. */
const LETTERS_PER_SECOND = 14;
/** Show the text anyway if no voice has started by then. */
const NO_VOICE_MS = 3_000;

type Run = {
  timer?: ReturnType<typeof setTimeout>;
  /** Stops the recording, if that is what is playing. */
  stopRecording?: () => void;
  /** Kept because Chrome drops the events of utterances nothing refers to. */
  utterances?: SpeechSynthesisUtterance[];
};

/**
 * Reads questions aloud: with the interviewer's recorded voice, or the browser's own voice if there is no recording.
 * `position` is how far the voice is, or null when all of the text should show. With `waiting`, nothing shows until the voice starts.
 */
export function useSpeech(language: InterviewSetup["language"], waiting: boolean) {
  const supported = useSupport(() => "AudioContext" in window || "speechSynthesis" in window);
  const [speaking, setSpeaking] = useState(false);
  const [position, setPosition] = useState<number | null>(waiting ? -1 : null);
  const active = useRef<Run | null>(null);

  const silence = useCallback(() => {
    clearInterval(active.current?.timer);
    active.current?.stopRecording?.();
    active.current = null;
    window.speechSynthesis?.cancel();
  }, []);
  useEffect(() => silence, [silence]);

  /** Goes quiet and shows all of the text. */
  const stop = useCallback(() => {
    silence();
    setSpeaking(false);
    setPosition(null);
  }, [silence]);
  useEffect(() => {
    beQuiet.addEventListener("quiet", stop);
    return () => beQuiet.removeEventListener("quiet", stop);
  }, [stop]);

  /** With `firstTimeId`, the words appear as they are spoken. Without it, the text stays as it is. */
  async function speak(question: Recording, firstTimeId?: string) {
    silence();
    const run: Run = {};
    active.current = run;
    const gone = () => active.current !== run;
    let appearing = firstTimeId !== undefined;
    const begin = () => {
      if (firstTimeId) heard.add(firstTimeId);
      setSpeaking(true);
    };
    const reach = (at: number) => {
      if (appearing) setPosition(at);
    };
    if (!firstTimeId) setSpeaking(true);

    run.timer = setTimeout(() => {
      appearing = false;
      setPosition(null);
    }, NO_VOICE_MS);

    const recording = await recordingOf(question);
    if (gone()) return;
    const playing = recording && (await play(recording, () => !gone() && stop()));
    if (gone()) return playing?.stop();
    clearInterval(run.timer);
    if (playing) {
      run.stopRecording = playing.stop;
      begin();
      run.timer = setInterval(() => reach(Math.floor(playing.share() * (question.text.length - 1))), 100);
      return;
    }
    if (!("speechSynthesis" in window)) return stop();
    browserVoice(run, question.text, { begin, reach, gone });
  }

  function browserVoice(run: Run, text: string, { begin, reach, gone }: { begin: () => void; reach: (at: number) => void; gone: () => boolean }) {
    const sentences = sentencesOf(text);
    let now: { start: number; end: number; since: number; reportsWords: boolean } | null = null;
    const asked = Date.now();

    run.utterances = sentences.map((sentence, index) => {
      const utterance = new SpeechSynthesisUtterance(sentence.text);
      utterance.lang = localeOf(language);
      utterance.voice = voiceFor(utterance.lang);
      utterance.onstart = () => {
        if (gone()) return;
        now = { start: sentence.start, end: sentence.start + sentence.text.length - 1, since: Date.now(), reportsWords: false };
        begin();
        reach(sentence.start);
      };
      utterance.onboundary = ({ name, charIndex }) => {
        if (gone() || !now || name !== "word") return;
        now.reportsWords = true;
        reach(sentence.start + charIndex);
      };
      utterance.onend = () => {
        if (!gone() && index === sentences.length - 1) stop();
      };
      utterance.onerror = () => {
        if (!gone()) stop();
      };
      return utterance;
    });

    run.timer = setInterval(() => {
      if (!now) return Date.now() - asked > NO_VOICE_MS ? stop() : undefined;
      const seconds = (Date.now() - now.since) / 1000;
      // Some voices stop without saying so. Never leave the text half shown.
      if (seconds > 4 + (now.end - now.start) / 5) return stop();
      if (!now.reportsWords) reach(Math.min(now.end, now.start + Math.floor(seconds * LETTERS_PER_SECOND)));
    }, 100);
    for (const utterance of run.utterances) window.speechSynthesis.speak(utterance);
  }

  return { supported, speaking, position, speak, stop };
}
