"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { deleteInterview } from "@/server/interviews";
import { SIGN_IN_OPTIONS } from "@/server/sign-in";
import { clearLocal } from "@/server/local-store";
import { adminClient, getUserId, isLocal, userClient } from "@/server/supabase";

export async function signIn(form: FormData) {
  const provider = SIGN_IN_OPTIONS.find(({ id }) => id === form.get("provider"))?.id;
  if (!provider) redirect("/?error=sign-in");
  const origin = (await headers()).get("origin");
  const { data, error } = await (await userClient()).auth.signInWithOAuth({ provider, options: { redirectTo: `${origin}/auth/callback` } });
  redirect(error ? "/?error=sign-in" : data.url);
}

export async function signOut() {
  await (await userClient()).auth.signOut({ scope: "local" });
  redirect("/");
}

export async function removeInterview(id: string) {
  await deleteInterview(z.uuid().parse(id));
  revalidatePath("/");
}

/** Deletes the signed-in person's own account. The database deletes their interviews with it. */
export async function deleteAccount() {
  const userId = await getUserId();
  if (!userId) throw new Error("Not signed in");
  if (isLocal) return clearLocal();
  const { error } = await adminClient().auth.admin.deleteUser(userId);
  if (error) throw error;
  await (await userClient()).auth.signOut({ scope: "local" });
}
