import { post } from "./api";

/* The interviewer's recorded voice, made by our server for each question. */

const loaded = new Map<string, Promise<ArrayBuffer | null>>();
const KEEP = 20;

export type Recording = { interviewId: string; index: number; text: string };

async function load({ interviewId, index }: Recording): Promise<ArrayBuffer> {
  // The demo needs no sign-in, so its recordings are ordinary files.
  if (interviewId === "demo") {
    const response = await fetch(`/demo/question-${index + 1}.mp3`);
    if (!response.ok) throw new Error("No recording");
    return response.arrayBuffer();
  }
  const { audio } = await post<{ audio: string }>(`/api/interviews/${interviewId}/speech`, { index });
  return Uint8Array.from(atob(audio), (letter) => letter.charCodeAt(0)).buffer;
}

/** Fetches the voice for a question, once. Call it early so she can start speaking at once. Null if there is none. */
export function recordingOf(wanted: Recording): Promise<ArrayBuffer | null> {
  // By text too: answering again can change the question that comes next.
  const key = `${wanted.interviewId}:${wanted.index}:${wanted.text}`;
  const known = loaded.get(key);
  if (known) return known;
  const recording = load(wanted).catch(() => {
    loaded.delete(key);
    return null;
  });
  loaded.set(key, recording);
  if (loaded.size > KEEP) loaded.delete(loaded.keys().next().value!);
  return recording;
}

let context: AudioContext | undefined;

/** Plays a recording. Resolves to null if this browser cannot play it now, for example before the first click. */
export async function play(recording: ArrayBuffer, onEnd: () => void): Promise<{ share: () => number; stop: () => void } | null> {
  try {
    context ??= new AudioContext();
    // Without a click first, some browsers never answer this, so do not wait for long.
    if (context.state !== "running") await Promise.race([context.resume(), new Promise((resolve) => setTimeout(resolve, 500))]);
    if (context.state !== "running") return null;
    const player = context;
    // Decoding empties the buffer it is given, so give it a copy.
    const sound = await player.decodeAudioData(recording.slice(0));
    const source = player.createBufferSource();
    source.buffer = sound;
    source.connect(player.destination);
    source.onended = onEnd;
    source.start();
    const began = player.currentTime;
    return {
      share: () => Math.min(1, (player.currentTime - began) / sound.duration),
      stop() {
        source.onended = null;
        source.stop();
      },
    };
  } catch {
    return null;
  }
}
