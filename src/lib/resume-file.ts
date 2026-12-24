import { post } from "./api";
import { MAX_PASTE } from "./interview";
import { MAX_SCAN_BYTES, MIN_RESUME_LETTERS, lettersIn } from "./schemas";

/* Reads a resume PDF in the browser. Only a scan leaves it, for the AI to read, and only when the person asks for that. */

const MAX_BYTES = 10 * 1024 * 1024;

/** A problem whose message can be shown to the person. */
export class ResumeError extends Error {}

/** The PDF holds pictures of the pages, or Hindi that lost its joined letters, so only the AI can read it. */
export class ScanError extends Error {}

/** The person does not see the text, so contact details are taken out for them. */
const withoutContacts = (text: string) => text.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "").replace(/\+\d[\d ()-]{8,16}\d|(?<!\d)[6-9]\d{4}[ -]?\d{5}(?!\d)/g, "");

/** The text as the interview keeps it. */
export const tidy = (text: string) =>
  withoutContacts(text)
    .replace(/\r\n?/g, "\n")
    .replace(/[\0\u00ad\u200b\ufeff]/g, "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, MAX_PASTE);

/** The text of a resume PDF. Throws a ResumeError if it cannot be read, or a ScanError if the AI could. */
export async function readResume(file: Blob): Promise<string> {
  if (file.size > MAX_BYTES) throw new ResumeError("This PDF is over 10 MB. Choose a smaller one.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  // By content, because a file's name can be wrong.
  if (String.fromCharCode(...bytes.subarray(0, 4)) !== "%PDF") throw new ResumeError("This is not a PDF. Save your resume as a PDF and upload that.");
  const { extractText, getDocumentProxy } = await import("unpdf");
  let text: string;
  try {
    const pdf = await getDocumentProxy(bytes);
    text = tidy((await extractText(pdf, { mergePages: false })).text.join("\n\n"));
    void pdf.cleanup();
  } catch (reason) {
    if (reason instanceof Error && reason.name === "PasswordException") throw new ResumeError("This PDF has a password. Save a copy without one and upload that.");
    throw new ResumeError("This PDF could not be read. It may be damaged. Try another copy.");
  }
  if (lettersIn(text) < MIN_RESUME_LETTERS || /\p{Script=Devanagari}/u.test(text)) throw new ScanError();
  return text;
}

const toBase64 = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

/** Sends a scanned PDF to the AI and returns the text it read. Errors have a message for the person. */
export async function readScan(file: Blob): Promise<string> {
  if (file.size > MAX_SCAN_BYTES) throw new ResumeError("The AI can read scans up to 3 MB. Save a smaller copy and upload that.");
  return tidy((await post<{ text: string }>("/api/resume", { pdf: await toBase64(file) })).text);
}
