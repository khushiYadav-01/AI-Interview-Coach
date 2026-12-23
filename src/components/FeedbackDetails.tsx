import type { Feedback } from "@/lib/schemas";
import { BulletList } from "./BulletList";
import { ScoreBars } from "./ScoreBars";

export function FeedbackDetails({ feedback, coding, lang }: { feedback: Feedback; coding: boolean; lang?: string }) {
  return (
    <>
      <ScoreBars scores={feedback} />
      {feedback.good.length > 0 && (
        <div>
          <h3>What worked</h3>
          <BulletList items={feedback.good} lang={lang} />
        </div>
      )}
      {feedback.improve.length > 0 && (
        <div>
          <h3>What to change</h3>
          <BulletList items={feedback.improve} lang={lang} />
        </div>
      )}
      <div>
        <h3>A stronger answer</h3>
        <p lang={coding ? undefined : lang} className={coding ? "pre code" : "pre"}>{feedback.stronger}</p>
        {!coding && feedback.stronger.includes("[") && <p className="soft">Fill the brackets with what really happened. In an interview, say only what is true: you may be asked for details.</p>}
      </div>
    </>
  );
}
