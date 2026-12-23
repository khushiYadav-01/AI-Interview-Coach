import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const sans = Schibsted_Grotesk({ variable: "--font-sans", subsets: ["latin"] });

const DESCRIPTION = "Practise job interviews with an AI coach in English, Hindi or Hinglish, and get scored, specific feedback on every answer.";

export const metadata: Metadata = {
  title: "AI Interview Coach",
  description: DESCRIPTION,
  openGraph: { title: "AI Interview Coach", description: DESCRIPTION, type: "website" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={sans.variable}>
      <body>
        {children}
        <footer className="soft">
          <Link href="/privacy">Privacy</Link>
        </footer>
      </body>
    </html>
  );
}
