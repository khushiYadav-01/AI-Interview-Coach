import Link from "next/link";
import { recentSkills, type ProgressPoint } from "@/lib/progress";
import { ProgressChart } from "./ProgressChart";
import { ScoreBars } from "./ScoreBars";

type Props = {
  title: string;
  points: ProgressPoint[];
  /** Offer an interview on the weakest skill. */
  practise?: boolean;
};

export function Progress({ title, points, practise = false }: Props) {
  if (!points.length) return null;
  const { scores, used, weakest } = recentSkills(points);
  return (
    <section className="pad">
      <div className="wide stack">
        <h2>{title}</h2>
        <div className="cols">
          {points.length > 1 ? <ProgressChart points={points} /> : <p>Finish one more interview to see how your scores change.</p>}
          <div className="stack">
            <h3>{used === 1 ? "Skills in the latest interview" : `Skills over the last ${used} interviews`}</h3>
            <ScoreBars scores={scores} />
            <p>{weakest ? `The lowest is ${weakest}.` : "All four skills are level, with no clear weak spot."}</p>
            {weakest && practise && (
              <Link className="btn go" href={`/?focus=${weakest}`}>
                Practise {weakest}
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
