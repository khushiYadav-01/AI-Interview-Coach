import type { Metadata } from "next";
import Link from "next/link";
import { InterviewScreen } from "@/components/InterviewScreen";
import { Progress } from "@/components/Progress";
import { DEMO, DEMO_PROGRESS } from "@/lib/demo";

export const metadata: Metadata = { title: "Demo: AI Interview Coach" };

export default function DemoPage() {
  return (
    <>
      <header>
        <b>AI Interview Coach</b>
        <Link className="btn" href="/">
          Start your own
        </Link>
      </header>
      <main>
        <p className="pink note">This is a sample interview written in advance. In your own interviews, the AI writes the questions and scores your answers.</p>
        <InterviewScreen initial={{ ...DEMO, turns: [{ ...DEMO.turns[0], feedback: null, next: null }], report: null }} demo={DEMO} />
        <Progress title="Example progress over five interviews" points={DEMO_PROGRESS} />
      </main>
    </>
  );
}
