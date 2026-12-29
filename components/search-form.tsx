"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTransition, type FormEvent } from "react";

type SearchFormProps = {
  words: string;
  journalId: string;
  journals: { id: string; title: string }[];
};

const fieldClass =
  "w-full rounded-2xl border border-line bg-surface-strong/70 px-4 py-3 text-sm text-foreground outline-none focus:border-accent/60";

// The search is in the address, so a result can be opened and come back from.
export function SearchForm({ words, journalId, journals }: SearchFormProps) {
  const router = useRouter();
  const [isSearching, startSearch] = useTransition();

  function search(form: HTMLFormElement) {
    const data = new FormData(form);
    const query = String(data.get("q") ?? "").trim();
    const journal = String(data.get("journal") ?? "");

    if (!query) {
      return;
    }

    const params = new URLSearchParams({ q: query });
    if (journal) {
      params.set("journal", journal);
    }
    startSearch(() => router.push(`/search?${params}`));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    search(event.currentTarget);
  }

  return (
    <form
      role="search"
      onSubmit={handleSubmit}
      className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,16rem)_auto_auto]"
    >
      <input
        type="search"
        name="q"
        required
        aria-label="Search words"
        placeholder="Topic, title or author"
        defaultValue={words}
        className={fieldClass}
      />
      <select
        name="journal"
        aria-label="Journal"
        defaultValue={journalId}
        // Narrows the search on show; with none, it waits for Search.
        onChange={(event) => {
          if (words && event.currentTarget.form) {
            search(event.currentTarget.form);
          }
        }}
        className={fieldClass}
      >
        <option value="">All my journals</option>
        {journals.map((journal) => (
          <option key={journal.id} value={journal.id}>
            {journal.title}
          </option>
        ))}
      </select>
      <button
        type="submit"
        disabled={isSearching}
        className="rounded-full bg-accent-fill px-5 py-3 text-sm font-semibold text-on-accent hover:bg-accent-fill-strong disabled:cursor-wait disabled:opacity-60"
      >
        {isSearching ? "Searching…" : "Search"}
      </button>
      {words ? (
        <Link
          href="/search"
          className="rounded-full border border-line bg-surface-strong/70 px-5 py-3 text-center text-sm font-semibold text-foreground hover:border-accent/40 hover:text-accent"
        >
          Clear
        </Link>
      ) : null}
    </form>
  );
}
