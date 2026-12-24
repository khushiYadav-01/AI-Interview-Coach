"use client";

import { Fragment, useState, type FormEvent } from "react";
import { COUNTS, INTERVIEWER, LANGUAGES, LEVELS, MAX_PASTE, QUICK_STARTS, ROLES, STYLES, TYPES, type InterviewSetup } from "@/lib/interview";
import { SKILLS } from "@/lib/scores";
import { OptionGroup } from "./OptionGroup";
import { Portrait } from "./Portrait";
import { ResumeField } from "./ResumeField";

const FOCUS = ["everything", ...SKILLS] as const;
const FEEDBACK = ["end", "each"] as const;
const STYLE_NAMES = { HR: "HR manager" };
const FEEDBACK_NAMES = { end: "At the end", each: "After every answer" };
/** Listening, two minutes of answer and the reply, for each question. */
const MINUTES = { 3: 10, 5: 15, 8: 25 } as const;

type Props = { initial: InterviewSetup; firstTime: boolean; onStart: (setup: InterviewSetup) => void; busy: boolean; error: string | null };

/** Says what to fix before anything is sent, or null when the form is ready. */
function problemWith({ role, jobDescription, resume }: InterviewSetup): string | null {
  if (!role.trim()) return "Enter the role you are interviewing for.";
  for (const [name, text] of [["job description", jobDescription], ["resume", resume]])
    if (text.length > MAX_PASTE) return `Your ${name} is ${text.length.toLocaleString("en")} characters. Shorten it to ${MAX_PASTE.toLocaleString("en")} or fewer.`;
  return null;
}

export function SetupForm({ initial, firstTime, onStart, busy, error }: Props) {
  const [setup, setSetup] = useState<InterviewSetup>(initial);
  const [problem, setProblem] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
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
    <form className="setup" onSubmit={handleSubmit}>
      <div className="pad">
        <h1>Before you go in</h1>
        <p className="soft">Set it up the way your real one will be.</p>
        {firstTime && (
          <p className="soft starters">
            Not sure? Start from{" "}
            {QUICK_STARTS.map((quick, i) => (
              <Fragment key={quick.name}>
                {i > 0 && (i === QUICK_STARTS.length - 1 ? " or " : ", ")}
                <button
                  type="button"
                  className="link"
                  onClick={() => {
                    setSetup((current) => ({ ...current, ...quick.setup }));
                    setProblem(null);
                  }}
                >
                  {quick.name}
                </button>
              </Fragment>
            ))}
            .
          </p>
        )}

        <section>
          <h2>The job</h2>
          <div className="field">
            <label className="label" htmlFor="role">
              Role
            </label>
            <input id="role" type="text" list="roles" maxLength={120} autoComplete="off" value={setup.role} onChange={(e) => update("role", e.target.value)} />
            <datalist id="roles">
              {ROLES.map((role) => (
                <option key={role} value={role} />
              ))}
            </datalist>
          </div>
          <OptionGroup legend="Level" name="level" options={LEVELS} value={setup.level} onChange={(v) => update("level", v)} />
          <ResumeField value={setup.resume} onChange={(text) => update("resume", text)} reading={reading} onReading={setReading} />
          {/* Open when filled in, so details kept from the last interview are not used unnoticed. */}
          <details open={Boolean(initial.company || initial.jobDescription)}>
            <summary>Add the company or job description</summary>
            <p className="soft">Questions then fit the real job, as they would on the day.</p>
            <div className="field">
              <label className="label" htmlFor="company">
                Company
              </label>
              <input id="company" type="text" maxLength={80} autoComplete="off" value={setup.company} onChange={(e) => update("company", e.target.value)} />
            </div>
            <div className="field">
              <label className="label" htmlFor="jobDescription">
                Job description
              </label>
              <textarea id="jobDescription" rows={4} placeholder="Paste the posting" value={setup.jobDescription} onChange={(e) => update("jobDescription", e.target.value)} />
            </div>
          </details>
        </section>

        <section>
          <h2>The interview</h2>
          <OptionGroup legend="Type" name="type" options={TYPES} value={setup.type} onChange={(v) => update("type", v)} />
          <OptionGroup legend="Language" name="language" options={LANGUAGES} value={setup.language} onChange={(v) => update("language", v)} />
          <OptionGroup legend="Questions" name="count" options={COUNTS} value={setup.count} onChange={(v) => update("count", v)} />
        </section>

        <section>
          <h2>{INTERVIEWER}</h2>
          <OptionGroup legend="Manner" name="style" options={STYLES} labels={STYLE_NAMES} value={setup.style} onChange={(v) => update("style", v)} />
          <div className="skill">
            <OptionGroup legend="Judges" name="focus" options={FOCUS} value={setup.focus ?? "everything"} onChange={(v) => update("focus", v === "everything" ? null : v)} />
          </div>
          <OptionGroup legend="Feedback" name="feedback" options={FEEDBACK} labels={FEEDBACK_NAMES} value={setup.liveFeedback ? "each" : "end"} onChange={(v) => update("liveFeedback", v === "each")} />
        </section>
      </div>

      <div className="brief night">
        <div className="stack">
          <Portrait mood={busy ? "thinking" : "waiting"} status={busy ? "Preparing your first question" : "Waiting for you"} />
          <h2>About {MINUTES[setup.count]} minutes with {INTERVIEWER}</h2>
          <p>Sit somewhere quiet. Answer out loud and finish every question, as you would on the day.</p>
          {message && (
            <p className="err" role="alert">
              {message}
            </p>
          )}
          <button className="btn go start-now" type="submit" disabled={busy || reading}>
            {busy ? <span className="wait">Preparing your first question</span> : "Start interview"}
          </button>
        </div>
      </div>
    </form>
  );
}
