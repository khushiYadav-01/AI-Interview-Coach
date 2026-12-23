"use client";

type Props = { fair: boolean | undefined; disabled: boolean; onRate: (fair: boolean) => void };

/** Asks whether a score felt fair. The answers show where the scoring needs work. */
export function RateScore({ fair, disabled, onRate }: Props) {
  return (
    <div className="row" role="group" aria-label="Was this score fair?">
      <span>{fair === undefined ? "Was this score fair?" : "Thanks. Was this score fair?"}</span>
      {[true, false].map((value) => (
        <button key={String(value)} type="button" className={fair === value ? "btn picked" : "btn"} aria-pressed={fair === value} disabled={disabled} onClick={() => onRate(value)}>
          {value ? "Yes" : "No"}
        </button>
      ))}
    </div>
  );
}
