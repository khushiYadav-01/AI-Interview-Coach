/* Keeps a half-written answer in this browser, so closing the app or reaching a limit does not lose it. */
const PREFIX = "draft:";
const keyOf = (interviewId: string, index: number) => `${PREFIX}${interviewId}:${index}`;

// Browsers can block storage. The app still works then, just without drafts.
function attempt<T>(work: () => T): T | null {
  try {
    return work();
  } catch {
    return null;
  }
}

export const readDraft = (interviewId: string, index: number) => attempt(() => localStorage.getItem(keyOf(interviewId, index)));
export const saveDraft = (interviewId: string, index: number, text: string) => void attempt(() => localStorage.setItem(keyOf(interviewId, index), text));
export const clearDraft = (interviewId: string, index: number) => void attempt(() => localStorage.removeItem(keyOf(interviewId, index)));

/** Forgets one interview's drafts, or everyone's: phones and computers get shared. */
export const clearDrafts = (interviewId = "") =>
  void attempt(() => {
    for (const key of Object.keys(localStorage)) if (key.startsWith(PREFIX + interviewId)) localStorage.removeItem(key);
  });
