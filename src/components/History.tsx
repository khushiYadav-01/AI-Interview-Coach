import Link from "next/link";
import { formatDate } from "@/lib/progress";
import { answerScore, average } from "@/lib/scores";
import { HISTORY_SIZE, listInterviews } from "@/server/interviews";
import { getUserId } from "@/server/supabase";
import { removeInterview } from "@/app/actions";
import { DeleteButton } from "./DeleteButton";

export async function History() {
  if (!(await getUserId())) return null;
  const interviews = await listInterviews();
  return (
    <section className="pad pink">
      <div className="wide stack">
        <div>
          <h2>Your past interviews</h2>
          <p className="soft">
            {interviews.length
              ? "Only you can see these in the app. Each one keeps your answers and any resume text you pasted, until you delete it." + (interviews.length === HISTORY_SIZE ? ` These are the latest ${HISTORY_SIZE}.` : "")
              : "Interviews are saved here as you go, so you can leave and come back."}
          </p>
        </div>
        <div>
          {interviews.map(({ id, setup, turns, report, created_at }) => {
            const scores = turns.flatMap((turn) => (turn.feedback ? [answerScore(turn.feedback)] : []));
            const score = average(scores);
            return (
              <div className="hist" key={id}>
                <div>
                  <b>
                    {setup.role}
                    {setup.company && `, ${setup.company}`}
                  </b>
                  <br />
                  <span className="soft">
                    {formatDate(created_at)}, {setup.type}, {scores.length} of {setup.count} answered
                  </span>
                </div>
                {scores.length > 0 ? (
                  <div className="score">
                    <span>Overall</span>
                    <div className="bar">
                      <i style={{ width: `${score * 20}%` }} />
                    </div>
                    <span>{score.toFixed(1)}</span>
                  </div>
                ) : (
                  <span />
                )}
                <div className="row">
                  <Link className="btn" href={`/interview/${id}`}>
                    {report ? "Open" : "Resume"}
                  </Link>
                  <DeleteButton action={removeInterview.bind(null, id)} text="Delete" confirm="Delete for good" interviewId={id} label={`Delete ${setup.role} interview`} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
