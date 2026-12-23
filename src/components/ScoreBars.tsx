import { SKILLS, type Skill } from "@/lib/scores";

export function ScoreBars({ scores }: { scores: Record<Skill, number> }) {
  return (
    <div>
      {SKILLS.map((skill) => (
        <div className="score" key={skill}>
          <span className="skill">{skill}</span>
          <div className="bar">
            <i style={{ width: `${scores[skill] * 20}%` }} />
          </div>
          <span>{Number.isInteger(scores[skill]) ? scores[skill] : scores[skill].toFixed(1)}</span>
        </div>
      ))}
    </div>
  );
}
