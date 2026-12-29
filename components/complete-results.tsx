"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Asks for what OpenAlex can add to the search results on show, then draws the
// page again if there was anything.
export function CompleteResults({ ids }: { ids: string[] }) {
  const router = useRouter();
  const body = JSON.stringify({ ids });

  useEffect(() => {
    let isCurrent = true;

    fetch("/api/search/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    })
      .then((response) => response.json())
      .then((answer: { changed?: boolean }) => {
        if (isCurrent && answer.changed) {
          router.refresh();
        }
      })
      // The results are fine without it.
      .catch(() => {});

    return () => {
      isCurrent = false;
    };
  }, [body, router]);

  return null;
}
