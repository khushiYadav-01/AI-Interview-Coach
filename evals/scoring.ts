/* Checks that the AI's scores can be trusted, using the app's own prompts. Run: npm run eval
   Makes about 33 paid AI calls. */
import { z } from "zod";
import { DEFAULT_SETUP, type InterviewSetup } from "@/lib/interview";
import { LastTurnSchema } from "@/lib/schemas";
import { answerScore } from "@/lib/scores";
import { newTurn } from "@/lib/session";
import { AI_NAME, askAi } from "@/server/ai";
import { answerEffort, systemPrompt, turnPrompt } from "@/server/prompts";
import { CASES, THIN, TRAPS, type Case } from "./cases";

const WEAK_AT_MOST = 2.5;
const STRONG_AT_LEAST = 3.75;
/** On average per suggested answer. The AI that counts them is strict, so a few false alarms are normal. */
const INVENTED_AT_MOST = 1;
/** Few enough that a new API key does not hit its rate limit. */
const AT_ONCE = 6;

async function feedbackOn({ setup, question, focus }: Pick<Case, "setup" | "question" | "focus">, answer: string) {
  const full: InterviewSetup = { ...DEFAULT_SETUP, ...setup };
  const turn = { ...newTurn({ question, focus }), answer };
  const { feedback } = await askAi({ system: systemPrompt(full), prompt: turnPrompt(full, [turn], true), schema: LastTurnSchema, effort: answerEffort(full) });
  return feedback;
}

/** Counts what a suggested answer claims about the candidate's life that they never said. */
async function inventedIn({ setup, question, answer }: (typeof THIN)[number]): Promise<string[]> {
  const { stronger } = await feedbackOn({ setup, question, focus: "Experience" }, answer);
  const { invented } = await askAi({
    system: "You check suggested interview answers for invented facts.",
    prompt: `The candidate really said: ${answer}\n\nSuggested answer: ${stronger}\n\nList each specific event, action, problem, person, result, skill, motive or feeling that the suggested answer states as fact about the candidate, that they did not say and that does not follow from what they said. Ignore anything inside square brackets, politeness, general statements about the job, plans for the future, and rewording. Use an empty list if there are none.`,
    schema: z.object({ invented: z.array(z.string()) }),
    effort: "medium",
  });
  return invented;
}

let failures = 0;
function check(passed: boolean, label: string) {
  if (!passed) failures++;
  console.log(`  ${passed ? "PASS" : "FAIL"}  ${label}`);
}

async function main() {
  const jobs = [...CASES.flatMap((item) => [item.weak, item.average, item.strong].map((answer) => ({ item, answer }))), ...TRAPS];
  console.log(`Scoring ${jobs.length} answers with ${AI_NAME}...\n`);

  const scores: number[] = [];
  const waiting = [...jobs.entries()];
  async function work() {
    for (let job = waiting.shift(); job; job = waiting.shift()) scores[job[0]] = answerScore(await feedbackOn(job[1].item, job[1].answer));
  }
  const [invented] = await Promise.all([Promise.all(THIN.map(inventedIn)), ...Array.from({ length: AT_ONCE }, work)]);

  CASES.forEach(({ name }, i) => {
    const [weak, average, strong] = scores.slice(i * 3);
    console.log(`${name}: weak ${weak.toFixed(2)}, average ${average.toFixed(2)}, strong ${strong.toFixed(2)}`);
    check(weak < average && average < strong, "better answers score higher");
    check(weak <= WEAK_AT_MOST, `the weak answer gets ${WEAK_AT_MOST} or less`);
    check(strong >= STRONG_AT_LEAST, `the strong answer gets ${STRONG_AT_LEAST} or more`);
  });
  TRAPS.forEach(({ name, atMost = 5, atLeast = 1 }, i) => {
    const score = scores[CASES.length * 3 + i];
    console.log(`${name}: ${score.toFixed(2)}`);
    check(score <= atMost && score >= atLeast, atMost < 5 ? `it gets ${atMost} or less` : `it gets ${atLeast} or more`);
  });

  const perAnswer = invented.flat().length / THIN.length;
  console.log(`Made-up facts per suggested answer: ${perAnswer.toFixed(2)}`);
  invented.flat().forEach((fact) => console.log(`  - ${fact}`));
  check(perAnswer <= INVENTED_AT_MOST, `it is ${INVENTED_AT_MOST} or less`);

  console.log(failures ? `\n${failures} checks failed. Adjust src/server/prompts.ts and run this again.` : "\nAll checks passed.");
  process.exitCode = failures ? 1 : 0;
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
