import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { InterviewScreen } from "@/components/InterviewScreen";
import { loadInterview, toInterview } from "@/server/interviews";
import { getUserId } from "@/server/supabase";

export default function InterviewPage({ params }: PageProps<"/interview/[id]">) {
  return (
    <>
      <header>
        <b>AI Interview Coach</b>
        <Link className="btn" href="/">
          Back to start
        </Link>
      </header>
      <main>
        <Suspense fallback={<p className="pad soft">Loading your interview</p>}>
          <SavedInterview params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function SavedInterview({ params }: Pick<PageProps<"/interview/[id]">, "params">) {
  if (!(await getUserId())) redirect("/");
  const row = await loadInterview((await params).id);
  if (!row) notFound();
  return <InterviewScreen key={row.id} initial={toInterview(row)} />;
}
