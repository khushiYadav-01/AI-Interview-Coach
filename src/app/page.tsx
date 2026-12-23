import Link from "next/link";
import { Suspense } from "react";
import { History } from "@/components/History";
import { InterviewScene } from "@/components/InterviewScene";
import { Progress } from "@/components/Progress";
import { RefreshOnReturn } from "@/components/RefreshOnReturn";
import { SignOutButton } from "@/components/SignOutButton";
import { StartInterview } from "@/components/StartInterview";
import { DEFAULT_SETUP } from "@/lib/interview";
import { toProgress } from "@/lib/progress";
import { SKILLS } from "@/lib/scores";
import { listInterviews } from "@/server/interviews";
import { getUserId, isConfigured, isLocal } from "@/server/supabase";
import { SIGN_IN_OPTIONS } from "@/server/sign-in";
import { signIn } from "./actions";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      <header>
        <b>AI Interview Coach</b>
        <Suspense>
          <AccountCorner />
        </Suspense>
      </header>
      <main>
        <RefreshOnReturn />
        <div className="split">
          <div className="green pad">
            <h1>Practise the interview before it counts</h1>
            <p className="lead">An AI interviewer asks questions in English, Hindi or Hinglish, follows up on vague answers, and tells you what to fix.</p>
            <InterviewScene />
          </div>
          <Suspense fallback={<p className="pad soft">Loading</p>}>
            <StartPanel searchParams={searchParams} />
          </Suspense>
        </div>
        <Suspense>
          <MyProgress />
          <History />
        </Suspense>
      </main>
    </>
  );
}

const demoLink = (
  <Link className="btn" href="/demo">
    Try the demo
  </Link>
);

async function MyProgress() {
  if (!(await getUserId())) return null;
  return <Progress title="Your progress" points={toProgress(await listInterviews())} practise />;
}

async function AccountCorner() {
  if (isLocal) return <span className="soft">Saved on this computer only</span>;
  if (!(await getUserId())) return null;
  return <SignOutButton />;
}

async function StartPanel({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { error, focus: wanted } = await searchParams;
  if (!isConfigured && !isLocal) {
    return (
      <div className="pad stack">
        <h2>Database not connected</h2>
        <p>Add the three Supabase values to .env.local, then restart the app. The README lists the steps. The demo works without them.</p>
        {demoLink}
      </div>
    );
  }
  if (await getUserId()) {
    const [latest] = await listInterviews();
    // "Practise depth" links here with ?focus=depth. A new key makes the form pick it up.
    const focus = SKILLS.find((skill) => skill === wanted) ?? null;
    return <StartInterview key={focus} initial={{ ...(latest?.setup ?? DEFAULT_SETUP), focus }} />;
  }
  return (
    <form className="pad stack" action={signIn}>
      <h2>Sign in to start</h2>
      <p>Your interviews and scores are saved to your account, so you can pick up where you left off.</p>
      {error && (
        <p className="err" role="alert">
          Sign-in did not finish. Try again.
        </p>
      )}
      <div className="row">
        {SIGN_IN_OPTIONS.map(({ id, name }) => (
          <button className="btn go" name="provider" value={id} key={id}>
            Sign in with {name}
          </button>
        ))}
        {demoLink}
      </div>
      <p>
        <Link href="/privacy">How your data is used</Link>
      </p>
    </form>
  );
}
