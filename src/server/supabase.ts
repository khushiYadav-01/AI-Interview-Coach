import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, isAuthRetryableFetchError } from "@supabase/supabase-js";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { cache } from "react";

const { SUPABASE_URL = "", SUPABASE_PUBLISHABLE_KEY = "", SUPABASE_SECRET_KEY = "" } = process.env;

export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY && SUPABASE_SECRET_KEY);

/** Before Supabase is set up, `npm run dev` keeps interviews in a file on this computer, with no sign-in. */
export const isLocal = !isConfigured && process.env.NODE_ENV === "development";

/** Acts as the signed-in person: the database's row rules decide what it can see. */
export async function userClient() {
  const store = await cookies();
  // Supabase checks the clock to see if the session has expired, so this must run per visit, never in a prerender.
  await io();
  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(items) {
        try {
          for (const { name, value, options } of items) store.set(name, value, options);
        } catch {
          // Pages cannot set cookies. src/proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

/** Skips the row rules, so every query made with it must filter by user id. */
export function adminClient() {
  return createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** The signed-in person's id, from a verified token, or null. Runs once per request. */
export const getUserId = cache(async (): Promise<string | null> => {
  // Wait for a real visit first. Otherwise a build without these settings would bake "signed out" into the pages.
  await io();
  if (isLocal) return "local";
  if (!isConfigured) return null;
  const { data, error } = await (await userClient()).auth.getClaims();
  // A failed connection is not the same as being signed out.
  if (isAuthRetryableFetchError(error)) throw error;
  return data?.claims.sub ?? null;
});
