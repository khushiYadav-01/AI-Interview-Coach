"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { messageOf, post } from "@/lib/api";
import type { InterviewSetup } from "@/lib/interview";
import { SetupForm } from "./SetupForm";

export function StartInterview({ initial, firstTime }: { initial: InterviewSetup; firstTime: boolean }) {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  // Next.js keeps this page's state after leaving it, so "busy" must end by itself once the next page is open.
  const [opening, startOpening] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function start(setup: InterviewSetup) {
    setCreating(true);
    setError(null);
    try {
      const { id } = await post<{ id: string }>("/api/interviews", { setup });
      startOpening(() => router.push(`/interview/${id}`));
    } catch (reason) {
      setError(messageOf(reason));
    }
    setCreating(false);
  }

  return <SetupForm initial={initial} firstTime={firstTime} onStart={(setup) => void start(setup)} busy={creating || opening} error={error} />;
}
