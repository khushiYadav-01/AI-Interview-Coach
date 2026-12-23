import { countFillers } from "@/lib/fillers";

/** Filler words in one or more answers. Shows nothing when there are none. */
export function FillerWords({ text }: { text: string }) {
  const found = countFillers(text);
  if (!found.length) return null;
  return (
    <div>
      <h3>Filler words</h3>
      <p>{found.map(({ word, count }) => `“${word}” ${count}×`).join(", ")}</p>
      <p className="soft">A simple word count, so some may be fine in context.</p>
    </div>
  );
}
