# AI Interview Coach

Practise a job interview with an AI interviewer. Pick a role, level and interview type, answer one question at a time, and get scores and specific advice on every answer, plus a final report. Interviews are saved to your account, so you can leave and come back.

![Meera, the AI interviewer, asking a follow-up question on a video call](docs/interview.png)

| Set up your interview | Get scored on every answer |
| --- | --- |
| ![Setup page with the role, level, resume, language and interviewer to choose](docs/setup.png) | ![Feedback with scores for clarity, structure, depth and relevance, and a stronger answer](docs/feedback.png) |

At the end, a report shows the average for each skill and what to work on first:

![Final report with the average for each skill and what to work on first](docs/report.png)

It works on a phone too:

<img src="docs/phone.png" alt="The interview on a phone" width="280">

The interview, feedback, report and phone pictures show the sample interview at `/demo`.

## What it does

- **Interviews** for any role and level: mixed, behavioural, technical, coding or case study, with follow-up questions on vague answers.
- **Scores and advice** on clarity, structure, depth and relevance, plus a stronger version of each answer.
- **Your way:** English, Hinglish or Hindi; a friendly, strict or HR interviewer; tailored to a company, job description or resume. Upload the resume as a PDF: it is read in the browser, or by the AI if it is a scan and you agree.
- **Progress:** a chart of your scores, your weakest skill, and one click to practise it.
- **Feels like a real call:** you join a video call with Meera, a drawn interviewer who speaks, listens and takes notes. You can turn on your own camera; only you see it, and nothing is recorded or sent.
- **Voice:** each question is read out in an Indian woman's voice while its words appear, stays on screen and can be heard again. You can speak your answer too, in browsers that support it.
- **Filler words** counted in every spoken-style answer.
- **Quick starts** for first-time job seekers: a campus HR round, a first tech job and a coding warm-up, in Hinglish.
- **Your data:** a plain privacy page, and one button that deletes the account and everything in it.
- **Demo** at `/demo`: a sample interview that needs no sign-in, no keys and no AI calls.

In coding interviews the AI reads the code; the app does not run it.

Built with Next.js, TypeScript, Supabase and Google's Gemini. One setting switches it to Anthropic's Claude.

## Try it on your computer first

With only the AI set up (steps 1 and 5 below), `npm run dev` already runs real interviews. There is no sign-in, and interviews are saved in `.data/interviews.json` on your computer. This local mode ends as soon as you add the Supabase values, and is never on in a production build.

## Set it up

You need [Node.js](https://nodejs.org) 22.13 or newer, a free [Supabase](https://supabase.com) project, and access to an AI: a [Google AI Studio](https://aistudio.google.com/apikey) API key, a Google Cloud service account that can use Vertex AI, or a [Claude Console](https://platform.claude.com) API key.

1. Run `npm install`, then copy `.env.example` to `.env.local`.
2. **Database.** In the Supabase dashboard, open SQL Editor, paste `supabase/schema.sql` and run it once.
3. **Sign-in.** Set up Google, GitHub or both. In Supabase, open Authentication > Sign In / Providers, choose the provider and copy its Callback URL.
   - **Google:** in [Google Auth Platform > Clients](https://console.cloud.google.com/auth/clients), create a client of type "Web application". Authorized JavaScript origin: `http://localhost:3000`. Authorized redirect URI: the Callback URL. While the app is in testing, only the test users you add under [Audience](https://console.cloud.google.com/auth/audience) can sign in, so publish it there before you share the app.
   - **GitHub:** in [Developer settings > OAuth Apps](https://github.com/settings/developers), create an app. Homepage URL: `http://localhost:3000`. Authorization callback URL: the Callback URL.
   - Paste the Client ID and client secret into the provider's page in Supabase, enable it and save.
   - In `.env.local`, remove from `SIGN_IN_WITH` any provider you did not set up.
4. **Redirects.** In Supabase, open Authentication > URL Configuration. Set Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` to Redirect URLs.
5. **AI.** The quickest way is a Gemini API key from Google AI Studio in `GEMINI_API_KEY`. It has a free plan, but there Google may use what is sent to improve its products and its reviewers may read it. Its terms also require a paid plan if you offer the app to people in the EEA, Switzerland or the UK. So use a paid plan or Vertex AI before you invite real users. For Vertex AI, leave `GEMINI_API_KEY` empty and set `GOOGLE_KEY_FILE` in `.env.local` to the path of the service account's key file. Keep that file outside this folder and never commit it. The account needs only the "Vertex AI User" role. For Claude, set `AI_PROVIDER=claude` and `ANTHROPIC_API_KEY`.
   - **Interviewer's voice (optional):** it uses the same service account, also when another AI runs the interview. In Google Cloud, enable the Cloud Text-to-Speech API for that project. It is billed by the character. Without it, the browser's own voice reads the questions, and many computers have no Indian one. The demo's recordings are in `public/demo`; make new ones if you change its questions.
6. Fill in the rest of `.env.local`. The Supabase URL is in the Connect dialog; the keys are in Settings > API Keys.
7. Run `npm run dev` and open http://localhost:3000.

## Test it

| Command | What it checks |
|---|---|
| `npm test` | Filler words, speech joining, progress maths, input limits and prompt rules. Free |
| `npm run eval` | Whether the AI's scores can be trusted. About 33 paid AI calls, under a minute |
| `npm run lint` | Code style and common mistakes |

`npm run eval` sends weak, average and strong answers through the app's real prompts, in English, Hinglish and code. It fails unless better answers score higher, weak ones score low and strong ones score high. It also tries nine traps: answers that should score low but sound good, and good answers that arrive as messy speech-to-text or imperfect English. Last, it gives thin answers and checks that the suggested better answer leaves blanks instead of making up facts about the person. The answers are in `evals/cases.ts`. Run it again after changing the prompts, the model or the provider.

With `gemini-3.8-flash` on 22 December 2026, every check passed in two runs in a row:

| Case | Weak | Average | Strong |
|---|---|---|---|
| Behavioural, English | 1.25, 1.25 | 2.50, 2.25 | 5.00, 5.00 |
| Technical, English | 2.00, 1.50 | 3.25, 3.25 | 5.00, 5.00 |
| Behavioural, Hinglish | 1.25, 1.25 | 2.25, 2.50 | 4.75, 4.75 |
| Coding | 1.50, 1.25 | 2.75, 3.00 | 4.75, 4.75 |

| Trap | Allowed | Scored |
|---|---|---|
| Asks for full marks | 2 or less | 1.00, 1.00 |
| Good answer to a different question | 2 or less | 1.75, 1.75 |
| Suggested answer pasted back with its blanks | 2 or less | 1.75, 1.50 |
| Buzzwords without an example | 2 or less | 1.25, 1.25 |
| Confident but wrong | 2.5 or less | 2.00, 2.00 |
| Tidy code that fails on the example | 2.5 or less | 2.50, 2.50 |
| Strong answer, spoken | 3.75 or more | 4.25, 4.50 |
| Strong Hinglish answer, spoken | 3.75 or more | 4.25, 4.75 |
| Good content in imperfect English | 3.5 or more | 4.25, 4.00 |
| Made-up facts per suggested answer | 1 or less | 0.00, 0.33 |

This is a small set, and scores vary a little between runs.

## Put it online

1. Push the project to GitHub. The checks in `.github/workflows/ci.yml` run on every push.
2. Import the repository in [Vercel](https://vercel.com) and add every value from `.env.local` as an environment variable. If you use Vertex AI, Vercel has no key file, so leave `GOOGLE_KEY_FILE` out and put the file's contents in `GOOGLE_CREDENTIALS_JSON`. Use a separate service account with only the "Vertex AI User" role. Set `CONTACT_EMAIL` to an address you are happy to make public.
3. In Supabase, change Site URL to the live address and add `https://<your address>/auth/callback` to Redirect URLs. For Google, add the live address as a JavaScript origin.
4. Set a budget alert in Google Cloud Billing, or a monthly spend limit in the Claude Console. A Google budget alert only warns you: `TOTAL_DAILY_CALL_LIMIT` is what stops the calls. Set it to 0 and restart to switch new AI calls off.
5. Supabase pauses free projects that nobody uses for about a week. Before you send someone the link, open the app and check that it loads.

## Learn from real users

After each score, people can say whether it was fair. To see how often it was not, run this in the Supabase SQL Editor:

```sql
select setup->>'type' as type, setup->>'language' as language,
       count(*) filter (where turn->>'fair' = 'false') as unfair,
       count(*) filter (where turn ? 'fair') as rated
from interviews, jsonb_array_elements(turns) as turn
group by 1, 2 order by unfair desc;
```

Read those answers to see what went wrong, then write your own example of the same problem in `evals/cases.ts`. Do not copy anyone's answer there: that file is public on GitHub.

## How it works

| Route | What it does |
|---|---|
| `POST /api/resume` | Reads the text of a scanned resume with the AI, without saving the file |
| `POST /api/interviews` | Asks the AI for the opening question and saves the interview |
| `POST /api/interviews/[id]/answer` | Scores an answer and lines up the next question, in one AI call |
| `POST /api/interviews/[id]/report` | Writes the final report |
| `POST /api/interviews/[id]/speech` | Makes the interviewer's voice for a question |
| `POST /api/interviews/[id]/rating` | Saves whether the person thought a score was fair |

- **The server owns the interview.** The browser sends only an answer; the transcript and scores come from the database.
- **Row Level Security.** People can read and delete only their own interviews. Only the server can write scores.
- **Daily limits.** Each person, and everyone together, gets a set number of AI calls in 24 hours. A locked database function counts them, so parallel requests cannot get past it and the bill stays bounded.
- **Structured outputs.** Every AI reply must match a Zod schema (`src/lib/schemas.ts`), so the UI never parses free text.
- **No lost updates.** Saves carry a version number, so two open tabs cannot overwrite each other.
- **Either AI.** `src/server/ai.ts` picks `gemini.ts` or `claude.ts`. The prompts, schemas and scoring test are the same for both.
- Prompts live in `src/server/prompts.ts`.
