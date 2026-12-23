import type { ProgressPoint } from "./progress";
import type { Interview } from "./session";

/* A made-up interview, written in advance, so the demo needs no sign-in and costs nothing. */
const SECOND = {
  question: "You said everyone used the dashboard. How did you know, and what changed because of it?",
  focus: "Measuring impact",
  followUp: true,
};
const THIRD = {
  question: "Sales dropped 15% last week and your manager wants to know why by this afternoon. How would you start?",
  focus: "Problem solving",
  followUp: false,
};

export const DEMO: Interview = {
  id: "demo",
  role: "Data analyst",
  type: "Mixed",
  language: "English",
  count: 3,
  liveFeedback: true,
  turns: [
    {
      question: "Tell me about a data project you are proud of. What was your part in it?",
      focus: "Ownership",
      followUp: false,
      answer: "I basically made a sales dashboard for my team during my internship. It had a lot of charts and actually everyone used it. It was a good project and I learned a lot from it.",
      feedback: {
        good: ["You chose a real project with real users."],
        improve: ["Say what the team could not do before the dashboard, so the listener knows why it mattered.", "Name what you did yourself: the data sources, the tool and one decision you made."],
        stronger:
          "In my internship, the sales team had [the problem before the dashboard]. I built one in [tool] that brought the data together automatically. I put [key metric] first, because [why the team needed it].",
        clarity: 3,
        structure: 2,
        depth: 1,
        relevance: 3,
      },
      next: SECOND,
      firstScore: null,
    },
    {
      ...SECOND,
      answer:
        "I checked the usage logs. Eleven of the fourteen people on the team opened it at least once a week. Before it, the Monday report took about three hours to build by hand. Afterwards it took ten minutes, so the team started reviewing numbers twice a week instead of once.",
      feedback: {
        good: ["You gave usage evidence: 11 of 14 people, every week.", "The before and after, three hours to ten minutes, makes the result easy to picture."],
        improve: ["Add one decision the team made from the data. That matters more than the time saved."],
        stronger:
          "Usage logs showed 11 of 14 people opened it weekly. The Monday report went from three hours to ten minutes, so the team reviewed numbers twice a week. That is how we noticed [a trend] early and [what the team did about it].",
        clarity: 4,
        structure: 4,
        depth: 4,
        relevance: 5,
      },
      next: THIRD,
      firstScore: null,
    },
    {
      ...THIRD,
      answer:
        "First I would check that the drop is real and not a tracking problem or a holiday. Then I would split sales by region, product and channel to see where it comes from. If one segment explains most of it, I would look at what changed there, like price, stock or a campaign ending. By the afternoon I would share what I know, what I do not know yet, and the next check.",
      feedback: {
        good: ["You checked the data before explaining it, which many candidates skip.", "You ended with an honest update for the manager instead of a guess."],
        improve: ["Say which split you would try first and why, to show you can prioritise under time pressure."],
        stronger:
          "First I would confirm the drop is real: tracking, holidays, late data. Then I would split by channel, because a single broken channel is quick to rule out, and by region and product next. By the afternoon I would share what is confirmed, what is still open, and my next check.",
        clarity: 4,
        structure: 5,
        depth: 3,
        relevance: 5,
      },
      next: null,
      firstScore: null,
    },
  ],
  report: {
    summary:
      "You would come across as a careful analyst who checks facts before drawing conclusions. The opening answer undersold you: the strongest evidence only came out after a follow-up, and not every interviewer will ask one.",
    strengths: ["You use numbers well once asked, such as 11 of 14 weekly users.", "Your approach to the sales drop was ordered and realistic for one afternoon."],
    priorities: ["Lead with the problem and the result, instead of waiting for a follow-up.", "Explain why you chose an approach as well as what you did."],
    practice: [
      "Tell the dashboard story again in 90 seconds, with the three-hour problem in your first sentence.",
      "Write down one decision and its reason for each project on your resume.",
      "Take a metric you know, imagine it fell 15%, and say your first three checks out loud.",
    ],
  },
};

function point(id: string, date: string, clarity: number, structure: number, depth: number, relevance: number): ProgressPoint {
  return { id, role: "Data analyst", date, scores: { clarity, structure, depth, relevance, overall: (clarity + structure + depth + relevance) / 4 } };
}

export const DEMO_PROGRESS: ProgressPoint[] = [
  point("1", "2 Nov 2026", 2.7, 2.0, 1.7, 3.0),
  point("2", "9 Nov 2026", 3.0, 2.3, 2.0, 3.3),
  point("3", "17 Nov 2026", 3.0, 3.0, 2.0, 3.7),
  point("4", "28 Nov 2026", 3.3, 3.3, 2.7, 3.7),
  point("5", "6 Dec 2026", 3.7, 3.7, 2.7, 4.3),
];
