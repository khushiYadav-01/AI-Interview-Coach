import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { userClient } from "@/server/supabase";

/** Google or GitHub sends people back here through Supabase, with a one-time code. */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const failed = !code || (await (await userClient()).auth.exchangeCodeForSession(code)).error;
  redirect(failed ? "/?error=sign-in" : "/");
}
