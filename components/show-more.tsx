"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

// The end of a list that has more to show. The longer list is another address,
// opened without moving the page.
export function ShowMore({ href }: { href: string }) {
  const router = useRouter();
  const [isLoading, startLoading] = useTransition();

  return (
    <button
      type="button"
      disabled={isLoading}
      onClick={() =>
        startLoading(() => router.replace(href, { scroll: false }))
      }
      className="w-full rounded-full border border-line bg-surface-strong/70 px-4 py-3 text-sm font-semibold text-foreground hover:border-accent/40 hover:text-accent disabled:cursor-wait disabled:opacity-60"
    >
      {isLoading ? "Loading…" : "Show more"}
    </button>
  );
}
