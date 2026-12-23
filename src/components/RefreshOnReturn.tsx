"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

/** Next.js shows the stored page after Back, without interviews started since. This loads the latest. */
export function RefreshOnReturn() {
  const router = useRouter();
  const seen = useRef(false);
  // Runs again each time a hidden page is shown.
  useEffect(() => {
    if (seen.current) router.refresh();
    seen.current = true;
  }, [router]);
  return null;
}
