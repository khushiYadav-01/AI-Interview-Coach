"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { clearDrafts } from "@/lib/draft";

type Props = {
  action: () => Promise<void>;
  text: string;
  confirm: string;
  /** Says what gets deleted, for screen readers, when `text` alone does not. */
  label?: string;
  /** Whose unsent answers in this browser to forget too. Leave out for all of them. */
  interviewId?: string;
  /** Where to go afterwards. Leave out to stay on the page. */
  goTo?: "/";
};

/** The second tap of a double tap can land on the confirm button, so ignore it for this long. */
const DOUBLE_TAP_MS = 800;

/** Asks once more before deleting. */
export function DeleteButton({ action, text, confirm, label, interviewId, goTo }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<"idle" | "confirm" | "failed">("idle");
  const askedAt = useRef(0);
  const [pending, startTransition] = useTransition();

  function ask() {
    askedAt.current = Date.now();
    setStep("confirm");
  }

  function remove() {
    if (Date.now() - askedAt.current < DOUBLE_TAP_MS) return;
    startTransition(async () => {
      try {
        await action();
        clearDrafts(interviewId);
        if (goTo) router.push(goTo);
      } catch {
        setStep("failed");
      }
    });
  }

  if (step !== "confirm")
    return (
      <button type="button" className="btn quiet" aria-label={step === "idle" ? label : undefined} onClick={ask}>
        {step === "idle" ? text : "Not deleted. Try again"}
      </button>
    );
  return (
    <div className="row" role="group" aria-label={label ?? text}>
      <button type="button" className="btn" autoFocus disabled={pending} onClick={() => setStep("idle")}>
        Keep
      </button>
      <button type="button" className="btn danger" disabled={pending} onClick={remove}>
        {pending ? "Deleting" : confirm}
      </button>
    </div>
  );
}
