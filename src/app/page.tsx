import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { History } from "@/components/History";
import { Portrait } from "@/components/Portrait";
import { Progress } from "@/components/Progress";
import { RefreshOnReturn } from "@/components/RefreshOnReturn";
import { SignOutButton } from "@/components/SignOutButton";
import { StartInterview } from "@/components/StartInterview";
import { DEFAULT_SETUP, INTERVIEWER } from "@/lib/interview";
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
        <Suspense fallback={<p className="pad soft">Loading</p>}>
          <StartPanel searchParams={searchParams} />
        </Suspense>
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

/** What someone sees before they can start: who will interview them, and the next step. */
function Welcome({ children }: { children: ReactNode }) {
  return (
    <div className="welcome">
      <div className="night pad stack">
        <Portrait mood="waiting" status="Waiting for you" />
        <h1>Face the interview before it counts</h1>
        <p className="lead">{INTERVIEWER} asks real questions out loud, in English, Hindi or Hinglish. She presses you on vague answers and scores you honestly.</p>
      </div>
      {children}
    </div>
  );
}

async function MyProgress() {
  if (!(await getUserId())) return null;
  return <Progress title="Your progress" points={toProgress(await listInterviews())} practise />;
}

async function AccountCorner() {
  if (isLocal) return <span className="soft">Saved on this computer</span>;
  if (!(await getUserId())) return null;
  return <SignOutButton />;
}

async function StartPanel({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const { error, focus: wanted } = await searchParams;
  if (!isConfigured && !isLocal) {
    return (
      <Welcome>
        <div className="pad stack">
          <h2>Your own interviews open soon</h2>
          <p>Until then, go through a sample interview: hear {INTERVIEWER} ask, see how answers are scored, and read the final report.</p>
          {/* Visitors only get here when the site runs without its Supabase values. The README says how to add them. */}
          <Link className="btn go" href="/demo">
            Try the demo
          </Link>
        </div>
      </Welcome>
    );
  }
  if (await getUserId()) {
    const [latest] = await listInterviews();
    // "Practise depth" links here with ?focus=depth. A new key makes the form pick it up.
    const focus = SKILLS.find((skill) => skill === wanted) ?? null;
    return <StartInterview key={focus} firstTime={!latest} initial={{ ...(latest?.setup ?? DEFAULT_SETUP), focus }} />;
  }
  return (
    <Welcome>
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
    </Welcome>
  );
}
