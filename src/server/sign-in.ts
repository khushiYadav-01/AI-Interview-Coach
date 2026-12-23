import "server-only";

const ALL = [
  { id: "google", name: "Google" },
  { id: "github", name: "GitHub" },
] as const;

const wanted = (process.env.SIGN_IN_WITH || "google,github").split(",").map((name) => name.trim().toLowerCase());

/** The sign-in buttons to show. Each one must also be turned on in Supabase. */
export const SIGN_IN_OPTIONS = ALL.filter(({ id }) => wanted.includes(id));
