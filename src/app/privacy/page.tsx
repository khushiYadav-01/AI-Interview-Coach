import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteAccount } from "@/app/actions";
import { DeleteButton } from "@/components/DeleteButton";
import { AI_NAME, USES_AI_STUDIO } from "@/server/ai";
import { getUserId } from "@/server/supabase";

export const metadata: Metadata = { title: "Privacy: AI Interview Coach" };

export default function PrivacyPage() {
  const contact = process.env.CONTACT_EMAIL;
  return (
    <>
      <header>
        <b>AI Interview Coach</b>
        <Link className="btn" href="/">
          Back to start
        </Link>
      </header>
      <main className="pad">
        <div className="stack prose">
          <h1>Your data</h1>
          <h2>What is saved</h2>
          <ul>
            <li>Your sign-in details from Google or GitHub, such as your email address, name and profile picture.</li>
            <li>Each interview: your choices, any company, job description or resume text you add, the questions, your answers, the scores and the report.</li>
            <li>Whether you marked a score as fair. The person who runs this app may read answers marked unfair to improve the scoring.</li>
            <li>The times of your requests in the last 24 hours, to apply the daily limits.</li>
            <li>Answers you have not sent yet, only in this browser, until you send them, sign out or delete the interview.</li>
          </ul>
          <h2>Who handles it</h2>
          <ul>
            <li>Supabase stores your account and your interviews. The company that hosts this website passes your requests on and may log technical details such as your IP address.</li>
            <li>{AI_NAME} receives your interview choices, any resume or job description, and your answers, to write questions and feedback. The app does not send it your name or email, but your resume may contain them.</li>
            <li>A resume PDF is read in your browser. Its text is saved with the interview, without the email addresses and phone numbers the app can spot. If the PDF is a scan or has Hindi text, and you choose to have the AI read it, the file is sent to {AI_NAME} once. This app does not save the file.</li>
            {USES_AI_STUDIO && <li>This app may be on Google&apos;s free plan. There, Google may use what it receives to improve its products, and its reviewers may read it. Do not enter personal or confidential details.</li>}
            <li>If you turn on your camera, the picture stays in your browser. It is not recorded or sent anywhere.</li>
            <li>If you speak your answer, your browser turns speech into text and may send the audio to the browser&apos;s maker. This app receives only the text. </li>
            <li>The interviewer&apos;s voice is made by Google from the text of each question. Your answers are not used for it. If it is not available, your browser&apos;s own voice reads the question.</li>
          </ul>
          <p>Other users cannot see your interviews. The person who runs this app can open the database. Leave out anything you would not want stored, such as your address or ID numbers.</p>
          <h2>Deleting it</h2>
          <p>Interviews stay until you delete them. You can delete one from your list of past interviews, or delete your whole account here. Neither can be undone.</p>
          <Suspense>
            <DeleteAccount />
          </Suspense>
          {contact && (
            <p>
              Questions: <a href={`mailto:${contact}`}>{contact}</a>
            </p>
          )}
        </div>
      </main>
    </>
  );
}

async function DeleteAccount() {
  if (!(await getUserId())) return <p className="soft">Sign in to delete your account.</p>;
  return <DeleteButton action={deleteAccount} text="Delete my account" confirm="Delete account and all interviews?" goTo="/" />;
}
