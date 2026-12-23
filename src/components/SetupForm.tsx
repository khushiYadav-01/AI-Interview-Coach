"use client";

import { useState, type FormEvent } from "react";
import { COUNTS, LANGUAGES, LEVELS, MAX_PASTE, QUICK_STARTS, ROLES, STYLES, TYPES, type InterviewSetup } from "@/lib/interview";
import { SKILLS } from "@/lib/scores";
import { OptionGroup } from "./OptionGroup";

const FOCUS = ["everything", ...SKILLS] as const;

type Props = { initial: InterviewSetup; onStart: (setup: InterviewSetup) => void; busy: boolean; error: string | null };

/** Says what to fix before anything is sent, or null when the form is ready. */
function problemWith({ role, jobDescription, resume }: InterviewSetup): string | null {
  if (!role.trim()) return "Enter the role you are interviewing for.";
  for (const [name, text] of [["job description", jobDescription], ["resume", resume]])
    if (text.length > MAX_PASTE) return `Your ${name} is ${text.length.toLocaleString("en")} characters. Shorten it to ${MAX_PASTE.toLocaleString("en")} or fewer.`;
  return null;
}

export function SetupForm({ initial, onStart, busy, error }: Props) {
  const [setup, setSetup] = useState<InterviewSetup>(initial);
  const [problem, setProblem] = useState<string | null>(null);
  const message = problem ?? error;

  function update<K extends keyof InterviewSetup>(key: K, value: InterviewSetup[K]) {
    setSetup((current) => ({ ...current, [key]: value }));
    setProblem(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = problemWith(setup);
    setProblem(found);
    if (!found) onStart({ ...setup, role: setup.role.trim() });
  }

  return (
    <form className="pad stack" onSubmit={handleSubmit}>
      <div role="group" aria-labelledby="quick">
        <p id="quick" className="kicker">
          New to interviews? Pick one to fill in the form
        </p>
        <div className="opts">
          {QUICK_STARTS.map((quick) => (
            <button
              key={quick.name}
              type="button"
              className="btn"
              onClick={() => {
                setSetup((current) => ({ ...current, ...quick.setup }));
                setProblem(null);
              }}
            >
              {quick.name}
            </button>
          ))}
        </div>
      </div>
      <div>
        <label htmlFor="role">Role</label>
        <input id="role" type="text" list="roles" maxLength={120} autoComplete="off" value={setup.role} onChange={(e) => update("role", e.target.value)} />
        <datalist id="roles">
          {ROLES.map((role) => (
            <option key={role} value={role} />
          ))}
        </datalist>
      </div>
      <OptionGroup legend="Level" name="level" options={LEVELS} value={setup.level} onChange={(v) => update("level", v)} />
      <OptionGroup legend="Interview type" name="type" options={TYPES} value={setup.type} onChange={(v) => update("type", v)} />
      <OptionGroup legend="Questions" name="count" options={COUNTS} value={setup.count} onChange={(v) => update("count", v)} />
      <OptionGroup legend="Language" name="language" options={LANGUAGES} value={setup.language} onChange={(v) => update("language", v)} />
      <OptionGroup legend="Interviewer" name="style" options={STYLES} value={setup.style} onChange={(v) => update("style", v)} />
      <div className="skill">
        <OptionGroup legend="Focus" name="focus" options={FOCUS} value={setup.focus ?? "everything"} onChange={(v) => update("focus", v === "everything" ? null : v)} />
      </div>
      {/* Open when filled in, so details kept from the last interview are not used unnoticed. */}
      <details open={Boolean(initial.company || initial.jobDescription || initial.resume)}>
        <summary>Tailor it to a company, job or resume</summary>
        <div className="stack">
          <div>
            <label htmlFor="company">Company</label>
            <input id="company" type="text" maxLength={80} autoComplete="off" value={setup.company} onChange={(e) => update("company", e.target.value)} />
          </div>
          <div>
            <label htmlFor="jobDescription">Job description</label>
            <textarea id="jobDescription" rows={4} placeholder="Paste the posting" value={setup.jobDescription} onChange={(e) => update("jobDescription", e.target.value)} />
          </div>
          <div>
            <label htmlFor="resume">Resume</label>
            <textarea id="resume" rows={4} placeholder="Paste the text of your resume" value={setup.resume} onChange={(e) => update("resume", e.target.value)} />
          </div>
        </div>
      </details>
      <label className="check">
        <input type="checkbox" checked={setup.liveFeedback} onChange={(e) => update("liveFeedback", e.target.checked)} />
        Show feedback after every answer
      </label>
      {message && (
        <p className="err" role="alert">
          {message}
        </p>
      )}
      <button className="btn go" type="submit" disabled={busy}>
        {busy ? <span className="wait">Preparing your first question</span> : "Start interview"}
      </button>
    </form>
  );
}
