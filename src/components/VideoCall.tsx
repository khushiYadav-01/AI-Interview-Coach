import type { ReactNode } from "react";
import type { useCamera } from "@/lib/camera";
import { INTERVIEWER } from "@/lib/interview";
import type { Mood } from "./Interviewer";
import { Portrait } from "./Portrait";

const DOING: Record<Mood, string> = {
  speaking: "Speaking",
  listening: "Listening to you",
  thinking: "Taking notes",
  waiting: "Waiting for your answer",
};

type Props = {
  mood: Mood;
  /** Replaces what the interviewer is doing. */
  status?: string;
  camera: ReturnType<typeof useCamera>;
};

/** The picture of the call: the interviewer, and the person's own camera in the corner. */
export function VideoCall({ mood, status = DOING[mood], camera }: Props) {
  const { stream, starting, error, turnOn, turnOff } = camera;
  return (
    <>
      <Portrait mood={mood} status={status}>
        <div className="self">
          {stream ? (
            <>
              <video
                ref={(video) => {
                  if (video && video.srcObject !== stream) video.srcObject = stream;
                }}
                autoPlay
                muted
                playsInline
                aria-label="Your camera"
              />
              <button type="button" onClick={turnOff}>
                Turn off
              </button>
            </>
          ) : (
            <button type="button" className="start" disabled={starting} onClick={() => void turnOn()}>
              {starting ? "Starting" : "Turn on my camera"}
            </button>
          )}
        </div>
      </Portrait>
      {error && (
        <p className="err" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

/** The moment before the call. The click also lets the browser play the interviewer's voice. */
export function WaitingRoom({ camera, role, count, index, onJoin }: { camera: Props["camera"]; role: string; count: number; index: number; onJoin: () => void }): ReactNode {
  return (
    <div className="call">
      <div className="lobby pad">
        <div className="stack">
          <VideoCall mood="waiting" status="Ready when you are" camera={camera} />
        </div>
        <div className="stack">
          <h1>{INTERVIEWER} is ready for you</h1>
          <p>
            {index === 0 ? `She will ask you ${count} questions for the ${role} role.` : `You are on question ${index + 1} of ${count} for the ${role} role.`} Treat it like the real thing.
          </p>
          <ul>
            <li>Sit up straight, in a quiet place.</li>
            <li>Put your notes away and your phone on silent.</li>
            <li>Speak your answers out loud, looking at {INTERVIEWER}.</li>
          </ul>
          <button type="button" className="btn go join" onClick={onJoin}>
            {index === 0 ? "Join the interview" : "Rejoin the interview"}
          </button>
          <p className="soft">Your camera is optional. Only you see it, and nothing is recorded or sent.</p>
        </div>
      </div>
    </div>
  );
}
