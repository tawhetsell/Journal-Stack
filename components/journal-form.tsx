"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { createJournalAction, updateJournalAction } from "@/app/actions";
import type { JournalMatch } from "@/lib/sources/title-search";

export type JournalFormValues = {
  id?: string;
  title?: string | null;
  sourceType?: string | null;
  sourceUrl?: string | null;
  issnElectronic?: string | null;
  issnPrint?: string | null;
  publisher?: string | null;
  homepageUrl?: string | null;
  followed?: boolean;
};

const inputClass =
  "rounded-2xl border border-line bg-surface-strong/70 px-4 py-3 text-sm outline-none focus:border-accent";
const labelClass =
  "text-xs font-semibold uppercase tracking-[0.18em] text-muted";

// State is seeded from props once, so the parent must give this a `key` that
// changes with the journal being edited.
export function JournalForm({ journal }: { journal?: JournalFormValues }) {
  const isEdit = Boolean(journal?.id);
  const router = useRouter();

  const [sourceType, setSourceType] = useState(journal?.sourceType ?? "rss");
  const [title, setTitle] = useState(journal?.title ?? "");
  const [sourceUrl, setSourceUrl] = useState(journal?.sourceUrl ?? "");
  const [issnElectronic, setIssnElectronic] = useState(
    journal?.issnElectronic ?? "",
  );
  const [issnPrint, setIssnPrint] = useState(journal?.issnPrint ?? "");
  const [publisher, setPublisher] = useState(journal?.publisher ?? "");
  const [homepageUrl, setHomepageUrl] = useState(journal?.homepageUrl ?? "");
  const [follow, setFollow] = useState(journal?.followed ?? !isEdit);
  const [showMore, setShowMore] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSaving, startSaving] = useTransition();

  const [lookupStatus, setLookupStatus] = useState<
    "idle" | "loading" | "error" | "done"
  >("idle");
  const [lookupMessage, setLookupMessage] = useState("");

  // Finding the journal by its title, when adding one.
  const [matches, setMatches] = useState<JournalMatch[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchMessage, setSearchMessage] = useState("");
  const [searchFailed, setSearchFailed] = useState(false);
  // Only the newest search may answer; typing or picking outdates the others.
  const searchCount = useRef(0);
  const typingPause = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(typingPause.current), []);

  const isRss = sourceType === "rss";

  function reportSearch(message: string, failed: boolean) {
    setSearchMessage(message);
    setSearchFailed(failed);
  }

  // Only a search the reader asked for says when it finds nothing.
  async function search(wanted: string, widely: boolean) {
    clearTimeout(typingPause.current);
    const count = ++searchCount.current;
    if (widely) {
      setIsSearching(true);
      reportSearch("", false);
    }

    let found: JournalMatch[] = [];
    let problem = "";
    try {
      const params = new URLSearchParams({ type: "title", title: wanted });
      if (widely) params.set("wide", "1");
      const res = await fetch(`/api/journal-lookup?${params}`);
      const data = await res.json();
      if (res.ok) {
        found = data.matches;
        if (found.length === 0) {
          problem =
            "No journal found with that title. Check the spelling, or fill in the form yourself.";
        }
      } else {
        problem = data.error ?? "The search did not work.";
      }
    } catch {
      problem = "The search did not work. Try again, or fill in the form yourself.";
    }

    if (count !== searchCount.current) return;
    setMatches(found);
    setIsSearching(false);
    if (widely) reportSearch(problem, true);
  }

  function handleTitle(value: string) {
    setTitle(value);
    if (isEdit) return;
    clearTimeout(typingPause.current);
    searchCount.current += 1;
    setMatches([]);
    setIsSearching(false);
    reportSearch("", false);
    if (value.trim().length >= 3) {
      typingPause.current = setTimeout(() => void search(value, false), 400);
    }
  }

  // Fills the form in from the journal picked, to be followed through Crossref.
  async function pick(match: JournalMatch) {
    const count = ++searchCount.current;
    setIsSearching(true);
    reportSearch("", false);

    try {
      const params = new URLSearchParams({ type: "picked", issn: match.issn });
      const res = await fetch(`/api/journal-lookup?${params}`);
      const data = await res.json();
      if (count !== searchCount.current) return;

      if (res.ok) {
        const print = data.issnPrint ?? "";
        setTitle(match.title);
        setMatches([]);
        setSourceType("crossref");
        setSourceUrl("");
        setPublisher(data.publisher ?? match.publisher ?? "");
        setHomepageUrl("");
        setIssnPrint(print);
        setIssnElectronic(data.issnElectronic ?? (print ? "" : match.issn));
        setShowMore(true);
        setLookupStatus("idle");
        setLookupMessage("");
        reportSearch("Filled in below. Click Add journal to save it.", false);
      } else {
        reportSearch(data.error ?? "The search did not work.", true);
      }
    } catch {
      if (count !== searchCount.current) return;
      reportSearch(
        "The search did not work. Try again, or fill in the form yourself.",
        true,
      );
    }
    setIsSearching(false);
  }

  async function handleLookup() {
    setLookupStatus("loading");
    setLookupMessage("");

    const params = new URLSearchParams({ type: sourceType });
    if (isRss) {
      params.set("url", sourceUrl);
    } else {
      params.set("issn", issnElectronic || issnPrint);
    }

    try {
      const res = await fetch(`/api/journal-lookup?${params.toString()}`);
      const data = await res.json();

      if (!res.ok) {
        setLookupStatus("error");
        setLookupMessage(data.error ?? "Lookup failed.");
        return;
      }

      if (data.title && !title.trim()) setTitle(data.title);
      if (data.publisher) setPublisher(data.publisher);
      if (data.homepageUrl) setHomepageUrl(data.homepageUrl);
      if (data.issnPrint) setIssnPrint(data.issnPrint);
      if (data.issnElectronic) setIssnElectronic(data.issnElectronic);

      setShowMore(true);
      setLookupStatus("done");
      setLookupMessage("Filled in what we could find. Review below, then save.");
    } catch {
      setLookupStatus("error");
      setLookupMessage("Lookup failed. Check the value and try again.");
    }
  }

  function handleSave(formData: FormData) {
    setSubmitError(null);

    startSaving(async () => {
      const result = isEdit
        ? await updateJournalAction(formData)
        : await createJournalAction(formData);

      if (!result.ok) {
        setSubmitError(result.error);
        return;
      }

      if (isEdit) {
        // Leaving edit mode changes the form's key, which remounts it blank.
        router.push("/journals");
        return;
      }

      setTitle("");
      setSourceUrl("");
      setIssnElectronic("");
      setIssnPrint("");
      setPublisher("");
      setHomepageUrl("");
      setFollow(true);
      setShowMore(false);
      setLookupStatus("idle");
      setLookupMessage("");
      setMatches([]);
      reportSearch("", false);
    });
  }

  return (
    <form
      onSubmit={(event) => {
        // Submitted by hand rather than through `action` so that a rejected
        // save leaves every field exactly as the user typed it.
        event.preventDefault();
        handleSave(new FormData(event.currentTarget));
      }}
      className="grid w-full gap-4"
    >
      {isEdit ? (
        <input type="hidden" name="journalId" value={journal?.id} />
      ) : null}

      {/* 1. Title */}
      <label className="grid gap-1.5">
        <span className={labelClass}>Journal title (required)</span>
        <input
          name="title"
          value={title}
          onChange={(e) => handleTitle(e.target.value)}
          onKeyDown={(e) => {
            // With only a title there is nothing to save yet, so Enter searches.
            if (e.key !== "Enter" || isEdit) return;
            if (sourceUrl || issnElectronic || issnPrint) return;
            e.preventDefault();
            void search(title, true);
          }}
          placeholder="e.g. Public Administration Review"
          autoComplete="off"
          className={inputClass}
          required
        />
      </label>

      {isEdit ? null : (
        <div className="grid gap-2">
          {matches.length > 0 ? (
            <ul
              aria-label="Journals found"
              className="grid gap-1 rounded-2xl border border-line bg-surface-strong/70 p-2"
            >
              {matches.map((match) => (
                <li key={match.issn}>
                  <button
                    type="button"
                    onClick={() => pick(match)}
                    disabled={isSearching}
                    className="grid w-full gap-0.5 rounded-xl px-3 py-2 text-left hover:bg-accent-soft disabled:opacity-50"
                  >
                    <span className="text-sm font-semibold text-foreground">
                      {match.title}
                    </span>
                    <span className="text-xs text-muted">
                      {[match.publisher, `ISSN ${match.issn}`]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : searchMessage && !searchFailed ? null : (
            <button
              type="button"
              onClick={() => search(title, true)}
              disabled={isSearching || title.trim().length < 3}
              className="justify-self-start rounded-full border border-line bg-surface-strong/70 px-4 py-2 text-sm font-semibold text-foreground hover:border-accent/40 hover:text-accent disabled:opacity-50"
            >
              {isSearching ? "Searching…" : "Find this journal"}
            </button>
          )}
          <p
            role="status"
            className={`text-sm ${searchFailed ? "text-danger" : "text-muted"} ${searchMessage ? "" : "hidden"}`}
          >
            {searchMessage}
          </p>
        </div>
      )}

      {/* 2. Source type */}
      <label className="grid gap-1.5">
        <span className={labelClass}>How should we pull articles?</span>
        <select
          name="sourceType"
          value={sourceType}
          onChange={(e) => setSourceType(e.target.value)}
          className={inputClass}
        >
          <option value="rss">RSS feed</option>
          <option value="crossref">Crossref (by ISSN)</option>
        </select>
      </label>

      {/* 3. Primary source identifier + lookup */}
      {isRss ? (
        <label className="grid gap-1.5">
          <span className={labelClass}>RSS feed URL (required for RSS)</span>
          <input
            name="sourceUrl"
            value={sourceUrl}
            onChange={(e) => setSourceUrl(e.target.value)}
            placeholder="https://onlinelibrary.wiley.com/feed/15406210/most-recent"
            className={inputClass}
          />
        </label>
      ) : (
        <label className="grid gap-1.5">
          <span className={labelClass}>
            Electronic ISSN (required for Crossref)
          </span>
          <input
            name="issnElectronic"
            value={issnElectronic}
            onChange={(e) => setIssnElectronic(e.target.value)}
            placeholder="1540-6210"
            className={inputClass}
          />
        </label>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={handleLookup}
          disabled={lookupStatus === "loading"}
          className="rounded-full border border-line bg-surface-strong/70 px-4 py-2 text-sm font-semibold text-foreground hover:-translate-y-0.5 hover:border-accent/40 hover:text-accent disabled:opacity-50"
        >
          {lookupStatus === "loading" ? "Looking up…" : "Look up journal details"}
        </button>
        {lookupMessage ? (
          <span
            className={`text-sm ${lookupStatus === "error" ? "text-danger" : "text-muted"}`}
          >
            {lookupMessage}
          </span>
        ) : null}
      </div>

      {/* 4. Optional extra details (kept in DOM so they always submit) */}
      <button
        type="button"
        onClick={() => setShowMore((v) => !v)}
        className="justify-self-start text-sm font-semibold text-accent hover:underline"
      >
        {showMore ? "Hide extra details" : "More details (optional)"}
      </button>

      <div className={showMore ? "grid gap-4 sm:grid-cols-2" : "hidden"}>
        <label className="grid gap-1.5">
          <span className={labelClass}>Publisher</span>
          <input
            name="publisher"
            value={publisher}
            onChange={(e) => setPublisher(e.target.value)}
            className={inputClass}
          />
        </label>
        <label className="grid gap-1.5">
          <span className={labelClass}>Homepage URL</span>
          <input
            name="homepageUrl"
            value={homepageUrl}
            onChange={(e) => setHomepageUrl(e.target.value)}
            className={inputClass}
          />
        </label>
        {/* The non-primary ISSN lives here so each field appears once. */}
        {isRss ? (
          <label className="grid gap-1.5">
            <span className={labelClass}>Electronic ISSN</span>
            <input
              name="issnElectronic"
              value={issnElectronic}
              onChange={(e) => setIssnElectronic(e.target.value)}
              className={inputClass}
            />
          </label>
        ) : null}
        <label className="grid gap-1.5">
          <span className={labelClass}>Print ISSN</span>
          <input
            name="issnPrint"
            value={issnPrint}
            onChange={(e) => setIssnPrint(e.target.value)}
            className={inputClass}
          />
        </label>
        {/* Keep the RSS URL in the payload when using Crossref, and vice
            versa, so switching source type never silently drops a value. */}
        {isRss ? null : (
          <input type="hidden" name="sourceUrl" value={sourceUrl} />
        )}
      </div>

      {/* 5. Follow toggle */}
      <label className="flex items-center gap-3 rounded-2xl border border-line bg-surface-strong/70 px-4 py-3 text-sm text-foreground">
        <input
          type="checkbox"
          name="followNow"
          checked={follow}
          onChange={(e) => setFollow(e.target.checked)}
          className="accent-[var(--accent)]"
        />
        Follow this journal (show its articles in Articles)
      </label>

      {submitError ? (
        <p role="alert" className="text-sm text-danger">
          {submitError}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={isSaving}
        className="rounded-full bg-accent-fill px-5 py-3 text-sm font-semibold text-on-accent hover:-translate-y-0.5 hover:bg-accent-fill-strong disabled:cursor-wait disabled:opacity-60"
      >
        {isSaving ? "Saving…" : isEdit ? "Save changes" : "Add journal"}
      </button>
    </form>
  );
}
