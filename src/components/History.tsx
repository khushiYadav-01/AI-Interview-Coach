import Link from "next/link";
import { formatDate } from "@/lib/progress";
import { answerScore, average } from "@/lib/scores";
import { HISTORY_SIZE, listInterviews, type InterviewRow } from "@/server/interviews";
import { getUserId } from "@/server/supabase";
import { removeInterview } from "@/app/actions";
import { DeleteButton } from "./DeleteButton";

const SHOWN = 5;

export async function History() {
  if (!(await getUserId())) return null;
  const interviews = await listInterviews();
  const unfinished = interviews.filter(({ report }) => !report).length;
  const [recent, older] = [interviews.slice(0, SHOWN), interviews.slice(SHOWN)];
  return (
    <section className="pad record">
      <div className="wide stack">
        <h2>Your record</h2>
        {interviews.length ? (
          <>
            {unfinished > 0 && (
              <p>
                {unfinished === 1 ? "One interview is unfinished." : `${unfinished} interviews are unfinished.`} A real interviewer would not wait. Finish what you started.
              </p>
            )}
            <div>{recent.map(row)}</div>
            {older.length > 0 && (
              <details>
                <summary>{older.length} older</summary>
                <div>{older.map(row)}</div>
              </details>
            )}
            <p className="soft">
              Only you can see these in the app. Each one keeps your answers and any resume text you pasted, until you delete it.
              {interviews.length === HISTORY_SIZE && ` These are the latest ${HISTORY_SIZE}.`}
            </p>
          </>
        ) : (
          <p className="soft">Every interview is saved here as you go, with your answers and scores.</p>
        )}
      </div>
    </section>
  );
}

function row({ id, setup, turns, report, created_at }: InterviewRow) {
  const scores = turns.flatMap((turn) => (turn.feedback ? [answerScore(turn.feedback)] : []));
  const state = report ? "Finished" : scores.length ? `Stopped after ${scores.length} of ${setup.count}` : "Not started";
  return (
    <div className="hist" key={id}>
      <div>
        <b>
          {setup.role}
          {setup.company && `, ${setup.company}`}
        </b>
        <br />
        <span className="soft">
          {setup.type}, {formatDate(created_at)}
        </span>
      </div>
      <span className={report ? "state done" : "state"}>{state}</span>
      <span className="mark">
        {scores.length > 0 && (
          <>
            <b>{average(scores).toFixed(1)}</b> <span className="soft">out of 5{!report && " so far"}</span>
          </>
        )}
      </span>
      <div className="row">
        <Link className="link" href={`/interview/${id}`}>
          {report ? "Read report" : scores.length ? "Continue" : "Begin"}
        </Link>
        <DeleteButton action={removeInterview.bind(null, id)} text="Delete" confirm="Delete for good" interviewId={id} label={`Delete ${setup.role} interview`} />
      </div>
    </div>
  );
}
