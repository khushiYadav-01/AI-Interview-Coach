"use client";

/** Shown when a page cannot load, for example because the database cannot be reached. */
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="pad stack">
      <h1>This page could not load</h1>
      <p>Your saved interviews are not affected. Check your connection, then try again.</p>
      <button type="button" className="btn go" onClick={() => retry()}>
        Try again
      </button>
    </div>
  );
}
