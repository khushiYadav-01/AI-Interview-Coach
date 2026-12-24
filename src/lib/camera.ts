import { useCallback, useEffect, useRef, useState } from "react";

const CAMERA_ERRORS: Record<string, string> = {
  NotAllowedError: "The camera is blocked. Allow it in your browser's site settings, or go on without it.",
  NotFoundError: "No camera was found. You can go on without it.",
  NotReadableError: "Another app is using the camera. Close it and try again, or go on without it.",
};

/** The person's own camera, shown only to them. The picture never leaves the browser and is not recorded. */
export function useCamera() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const here = useRef(true);

  const turnOff = useCallback(() => setStream(null), []);

  // Never leave the camera on after the page is gone, even if permission came late.
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);
  useEffect(() => {
    if (!stream) return;
    const forget = () => setStream(null);
    // Next.js keeps this page after leaving it. Coming back, the camera is already stopped.
    const check = setTimeout(() => !stream.active && forget());
    const tracks = stream.getTracks();
    for (const track of tracks) track.addEventListener("ended", forget);
    return () => {
      clearTimeout(check);
      for (const track of tracks) {
        track.removeEventListener("ended", forget);
        track.stop();
      }
    };
  }, [stream]);

  async function turnOn() {
    setError(null);
    setStarting(true);
    try {
      const started = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 } } });
      if (here.current) setStream(started);
      else started.getTracks().forEach((track) => track.stop());
    } catch (reason) {
      setError(CAMERA_ERRORS[(reason as Error).name] ?? "The camera could not be started. You can go on without it.");
    }
    setStarting(false);
  }

  return { stream, starting, error, turnOn, turnOff };
}
