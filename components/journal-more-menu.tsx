"use client";

import Link from "next/link";
import { useState } from "react";

import {
  deleteJournalAction,
  refreshJournalAction,
  toggleFollowAction,
} from "@/app/actions";
import { useDropdown } from "@/components/use-dropdown";
import type { RefreshSummary } from "@/lib/types";

type JournalMoreMenuProps = {
  journalId: string;
  title: string;
  followed: boolean;
};

const itemBase =
  "flex w-full items-center rounded-xl px-3 py-1.5 text-left text-sm hover:bg-accent-soft disabled:cursor-wait disabled:opacity-60";
const itemClass = `${itemBase} text-foreground`;

// A journal's actions in one menu, as in the iPhone app: Follow or Unfollow,
// Refresh source, Edit and Delete. A row of these on every card drew the eye
// from the journals. What a refresh found shows under the menu, on the card.
export function JournalMoreMenu({
  journalId,
  title,
  followed,
}: JournalMoreMenuProps) {
  const { details, close } = useDropdown();
  const [summary, setSummary] = useState<RefreshSummary | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    close();
    setSummary(null);
    setRefreshing(true);
    const formData = new FormData();
    formData.set("journalId", journalId);
    try {
      setSummary(await refreshJournalAction(formData));
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-2 self-end lg:self-start">
      <details ref={details} className="relative">
        <summary
          aria-label={`More actions for ${title}`}
          className="flex cursor-pointer list-none items-center gap-1.5 rounded-full bg-accent-soft px-4 py-2 text-sm font-semibold text-accent hover:-translate-y-0.5 [&::-webkit-details-marker]:hidden"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4 fill-none stroke-current"
            strokeWidth="1.8"
          >
            <circle cx="12" cy="12" r="9" />
            <circle cx="8" cy="12" r="0.6" fill="currentColor" />
            <circle cx="12" cy="12" r="0.6" fill="currentColor" />
            <circle cx="16" cy="12" r="0.6" fill="currentColor" />
          </svg>
          More
        </summary>

        <div
          role="menu"
          aria-label={`Actions for ${title}`}
          className="absolute right-0 z-30 mt-2 w-48 rounded-2xl border border-line bg-surface-strong p-2 shadow-[var(--shadow)]"
        >
          <form action={toggleFollowAction} onSubmit={close}>
            <input type="hidden" name="journalId" value={journalId} />
            <button type="submit" role="menuitem" className={itemClass}>
              {followed ? "Unfollow" : "Follow"}
            </button>
          </form>
          <button
            type="button"
            role="menuitem"
            disabled={refreshing}
            onClick={refresh}
            className={itemClass}
          >
            Refresh source
          </button>
          <Link
            href={`/journals?edit=${journalId}`}
            role="menuitem"
            onClick={close}
            className={itemClass}
          >
            Edit
          </Link>
          <form
            action={deleteJournalAction}
            onSubmit={(event) => {
              if (
                !window.confirm(
                  `Delete "${title}"? This also removes its cached articles and saved items.`,
                )
              ) {
                event.preventDefault();
                return;
              }
              close();
            }}
            className="mt-1 border-t border-line pt-1"
          >
            <input type="hidden" name="journalId" value={journalId} />
            <button
              type="submit"
              role="menuitem"
              className={`${itemBase} text-danger`}
            >
              Delete
            </button>
          </form>
        </div>
      </details>

      {refreshing ? (
        <p role="status" className="text-sm text-muted">
          Refreshing…
        </p>
      ) : summary ? (
        <p
          role="status"
          className={`max-w-xs text-right text-sm ${summary.failed ? "text-danger" : "text-muted"}`}
        >
          {summary.message}
        </p>
      ) : null}
    </div>
  );
}
