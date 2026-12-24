"use client";

import { useRef, useState } from "react";
import { messageOf } from "@/lib/api";
import { ResumeError, ScanError, readResume, readScan } from "@/lib/resume-file";

type Props = {
  value: string;
  onChange: (text: string) => void;
  /** A file is being read. Starting now would leave it out. */
  reading: boolean;
  onReading: (reading: boolean) => void;
};

/** Add a resume as a PDF. Shows the file's name, not its text. */
export function ResumeField({ value, onChange, reading, onReading }: Props) {
  // The name is not saved with an interview, only the text.
  const [name, setName] = useState("Resume from your last interview");
  const [problem, setProblem] = useState<string | null>(null);
  /** A file only the AI can read, until the person agrees to send it. */
  const [scan, setScan] = useState<File | null>(null);
  const picker = useRef<HTMLInputElement>(null);

  async function read(file: File, how: (file: File) => Promise<string>) {
    onReading(true);
    setProblem(null);
    try {
      onChange(await how(file));
      setName(file.name);
      setScan(null);
    } catch (reason) {
      if (reason instanceof ScanError) setScan(file);
      else setProblem(how === readScan || reason instanceof ResumeError ? messageOf(reason) : "The PDF could not be read. Check your connection and try again.");
    }
    onReading(false);
  }

  function choose(file: File) {
    // A new file replaces the old one, so a failed upload never leaves the wrong resume in use.
    onChange("");
    setScan(null);
    void read(file, readResume);
  }

  return (
    <div className="field">
      <span className="label" id="resume-label">
        Resume
      </span>
      <div className="resume" role="group" aria-labelledby="resume-label">
        {value && !reading && <p className="file">{name}</p>}
        {scan && !reading && (
          <p>
            <b className="file">{scan.name}</b> is a scan or has Hindi text, so the AI has to read it. The file is sent to the AI once, and this app does not save it.
          </p>
        )}
        <div className="row">
          {scan && !reading && (
            <button type="button" className="btn go" onClick={() => void read(scan, readScan)}>
              Read it with AI
            </button>
          )}
          <button type="button" className={value || scan ? "link" : "btn"} disabled={reading} onClick={() => picker.current?.click()}>
            {reading ? <span className="wait">Reading your resume</span> : value || scan ? "Change" : "Upload PDF"}
          </button>
          {(value || scan) && !reading && (
            <button
              type="button"
              className="link"
              onClick={() => {
                onChange("");
                setScan(null);
                setProblem(null);
              }}
            >
              Remove
            </button>
          )}
        </div>
        <input
          ref={picker}
          id="resume-file"
          type="file"
          aria-label="Resume PDF"
          accept=".pdf,application/pdf"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            // Cleared so choosing the same file again still counts as a change.
            e.target.value = "";
            if (file) choose(file);
          }}
        />
        {problem && (
          <p className="err" role="alert">
            {problem}
          </p>
        )}
        {!value && !scan && !problem && !reading && <p className="soft">Questions then come from your own projects and experience.</p>}
      </div>
    </div>
  );
}
