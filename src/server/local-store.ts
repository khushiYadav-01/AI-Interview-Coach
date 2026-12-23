import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { InterviewRow } from "./interviews";

/* Stands in for Supabase on the developer's own computer, so the app can be used before the database is set up.
   One person, one file. It is never used in a production build: see `isLocal` in supabase.ts. */

type Data = { interviews: InterviewRow[]; calls: number[] };

const DAY_MS = 24 * 60 * 60 * 1000;
const FOLDER = path.join(/* turbopackIgnore: true */ process.cwd(), ".data");
const FILE = path.join(FOLDER, "interviews.json");

async function read(): Promise<Data> {
  try {
    return JSON.parse(await readFile(FILE, "utf8")) as Data;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { interviews: [], calls: [] };
    throw error;
  }
}

let queue: Promise<unknown> = Promise.resolve();

/** Changes the file one request at a time, so two cannot overwrite each other. */
function change<T>(edit: (data: Data) => T): Promise<T> {
  const result = queue.then(async () => {
    const data = await read();
    const value = edit(data);
    await mkdir(FOLDER, { recursive: true });
    // Write beside it, then swap, so a crash cannot leave half a file.
    await writeFile(`${FILE}.new`, JSON.stringify(data, null, 1));
    await rename(`${FILE}.new`, FILE);
    return value;
  });
  queue = result.catch(() => {});
  return result;
}

export const listLocal = async (limit: number) => (await read()).interviews.slice(0, limit);

export const loadLocal = async (id: string) => (await read()).interviews.find((row) => row.id === id) ?? null;

export const deleteLocal = (id: string) =>
  change((data) => {
    data.interviews = data.interviews.filter((row) => row.id !== id);
  });

export const createLocal = (row: Pick<InterviewRow, "user_id" | "setup" | "turns">) =>
  change((data) => {
    const id = randomUUID();
    data.interviews.unshift({ ...row, id, report: null, version: 1, created_at: new Date().toISOString() });
    return id;
  });

/** Null when the interview was changed since `version`. */
export const saveLocal = (id: string, version: number, changes: Partial<InterviewRow>) =>
  change((data) => {
    const row = data.interviews.find((saved) => saved.id === id && saved.version === version);
    return row ? Object.assign(row, changes, { version: version + 1 }) : null;
  });

export const claimLocal = (limit: number) =>
  change((data) => {
    data.calls = data.calls.filter((time) => time > Date.now() - DAY_MS);
    if (data.calls.length >= limit) return "user_limit";
    data.calls.push(Date.now());
    return "ok";
  });

export const refundLocal = () =>
  change((data) => {
    data.calls.pop();
  });

export const clearLocal = () => queue.then(() => rm(FILE, { force: true }));
