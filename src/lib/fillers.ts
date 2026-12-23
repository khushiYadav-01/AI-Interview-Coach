const WORDS = ["um", "uh", "basically", "actually", "literally", "you know", "i mean", "sort of", "kind of", "matlab", "yaani", "मतलब", "यानी"];
/** "Like" is usually a normal word, so count it only where it is clearly filler: "was like", "and like", ", like,". */
const FILLER_LIKE = /\b(?:was|and|so|but|just|um|uh|basically)\s+like\b|,\s*like\s*,/g;

/** The word on its own, in any script: \b only knows English letters. */
const alone = (word: string) => new RegExp(`(?<![\\p{L}\\p{M}])${word}(?![\\p{L}\\p{M}])`, "gu");

export type FillerCount = { word: string; count: number };

/** Counts common filler words, most used first. */
export function countFillers(text: string): FillerCount[] {
  const plain = text.toLowerCase();
  const count = (pattern: RegExp) => plain.match(pattern)?.length ?? 0;
  return [...WORDS.map((word) => ({ word, count: count(alone(word)) })), { word: "like", count: count(FILLER_LIKE) }]
    .filter((found) => found.count > 0)
    .sort((a, b) => b.count - a.count);
}
