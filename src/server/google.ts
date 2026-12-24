import "server-only";
import { readFileSync } from "node:fs";
import { GoogleAuth } from "google-auth-library";
import type { InterviewSetup } from "@/lib/interview";
import { AiError } from "./errors";

/**
 * A Google service account's key: a file path, or the file's contents where there are no files, such as Vercel.
 * The path is not in GOOGLE_APPLICATION_CREDENTIALS, because a value set in Windows for other tools would win over .env.local.
 */
export function googleCredentials() {
  const { GOOGLE_CREDENTIALS_JSON, GOOGLE_KEY_FILE = "" } = process.env;
  try {
    return JSON.parse(GOOGLE_CREDENTIALS_JSON || readFileSync(/* turbopackIgnore: true */ GOOGLE_KEY_FILE, "utf8"));
  } catch {
    // Do not pass the error on: a JSON error can quote part of the key.
    throw new AiError("setup", "Google credentials are missing or unreadable");
  }
}

/** An Indian woman's voice. Hinglish uses the Hindi one, which reads Hindi words in Roman script well. */
const voiceFor = (language: InterviewSetup["language"]) => (language === "English" ? { languageCode: "en-IN", name: "en-IN-Chirp3-HD-Kore" } : { languageCode: "hi-IN", name: "hi-IN-Chirp3-HD-Kore" });

let auth: GoogleAuth | undefined;
/** Recent recordings, so asking again for the same question costs nothing. */
const recent = new Map<string, Promise<string>>();
const KEEP = 60;

/** Reads a question out with Google Cloud Text-to-Speech. Returns an MP3 in base64. */
export function speechFor(text: string, language: InterviewSetup["language"]): Promise<string> {
  const key = `${language}:${text}`;
  const known = recent.get(key);
  if (known) return known;
  const made = record(text, language);
  recent.set(key, made);
  made.catch(() => recent.delete(key));
  if (recent.size > KEEP) recent.delete(recent.keys().next().value!);
  return made;
}

async function record(text: string, language: InterviewSetup["language"]): Promise<string> {
  auth ??= new GoogleAuth({ credentials: googleCredentials(), scopes: "https://www.googleapis.com/auth/cloud-platform" });
  const response = await fetch("https://texttospeech.googleapis.com/v1/text:synthesize", {
    method: "POST",
    headers: { Authorization: `Bearer ${await auth.getAccessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ input: { text }, voice: voiceFor(language), audioConfig: { audioEncoding: "MP3" } }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new AiError("setup", `Text-to-Speech answered ${response.status}`);
  return (await response.json()).audioContent;
}
