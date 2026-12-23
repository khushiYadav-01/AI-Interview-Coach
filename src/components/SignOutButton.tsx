"use client";

import { signOut } from "@/app/actions";
import { clearDrafts } from "@/lib/draft";

export function SignOutButton() {
  return (
    <form action={signOut} onSubmit={() => clearDrafts()}>
      <button className="btn">Sign out</button>
    </form>
  );
}
