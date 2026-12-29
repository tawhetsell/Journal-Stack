import { FETCH_TIMEOUT_MS } from "@/lib/utils";

// Finding a journal by its title, for the journal form. OpenAlex knows the
// titles; Crossref then says whether it carries the journal, and which of its
// ISSNs is which (app/api/journal-lookup). The iPhone app does the same.

export type JournalMatch = {
  title: string;
  publisher: string | null;
  issn: string;
};

// Shorter than this matches far too much. Three, because of titles known by
// their initials.
export const SHORTEST_TITLE = 3;
const MOST_MATCHES = 6;
const ISSN = /^\d{4}-\d{3}[\dXx]$/;

// Suggestions have `hint` and `external_id`; the full search has
// `host_organization_name` and `issn_l`.
type Source = {
  display_name?: string | null;
  hint?: string | null;
  external_id?: string | null;
  host_organization_name?: string | null;
  issn_l?: string | null;
};

function ask(url: string) {
  return fetch(url, {
    headers: { "User-Agent": "literature-access-app/0.1" },
    cache: "no-store",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
}

async function sources(url: string) {
  const response = await ask(url);
  if (!response.ok) {
    throw new Error(`OpenAlex answered ${response.status}`);
  }

  const { results = [] } = (await response.json()) as { results?: Source[] };
  const matches = new Map<string, JournalMatch>();

  for (const source of results) {
    const title = source.display_name;
    const issn = source.issn_l ?? source.external_id;
    // Without an ISSN there is nothing to follow it by.
    if (!title || !issn || !ISSN.test(issn) || matches.has(issn)) {
      continue;
    }
    const publisher = source.host_organization_name ?? source.hint ?? null;
    matches.set(issn, {
      title,
      publisher: publisher === "host organization unknown" ? null : publisher,
      issn,
    });
  }

  return [...matches.values()].slice(0, MOST_MATCHES);
}

// Journals with a title like this one, best first. Suggestions are free to ask
// for, so they can be asked while the reader types. They need the words as they
// are in the title; the full search is looser, but has a small daily allowance
// shared by everyone on one network, so it is asked only when `widely` is set
// and there were no suggestions.
export async function findJournals(title: string, widely: boolean) {
  const words = title.trim();
  if (words.length < SHORTEST_TITLE) {
    return [];
  }

  const query = encodeURIComponent(words);
  const suggested = await sources(
    `https://api.openalex.org/autocomplete/sources?filter=type:journal&q=${query}`,
  );
  if (suggested.length > 0 || !widely) {
    return suggested;
  }

  return sources(
    `https://api.openalex.org/sources?filter=type:journal&per-page=10&select=display_name,issn_l,host_organization_name&search=${query}`,
  );
}

// The journal's other ISSNs. Crossref files some journals under only one.
export async function otherIssns(issn: string) {
  if (!ISSN.test(issn)) {
    return [];
  }

  try {
    const response = await ask(
      `https://api.openalex.org/sources/issn:${issn}?select=issn`,
    );
    if (!response.ok) {
      return [];
    }
    const answer = (await response.json()) as { issn?: string[] | null };
    return (answer.issn ?? [])
      .filter((other) => other !== issn && ISSN.test(other))
      .slice(0, 3);
  } catch {
    return [];
  }
}
