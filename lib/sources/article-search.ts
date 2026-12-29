import type { Journal } from "@prisma/client";

import {
  articleFromCrossrefWork,
  crossrefWorksFrom,
  type CrossrefPayload,
} from "@/lib/sources/crossref";
import type { NormalizedArticleInput } from "@/lib/types";
import { FETCH_TIMEOUT_MS } from "@/lib/utils";

// Finding articles of any age by topic, title or author. Crossref does the
// searching. The iPhone app does the same (ArticleSearch.swift).

// How many of Crossref's best matches are looked through.
const MOST_MATCHES = 200;
// How many to show when no article has every word.
const CLOSEST = 20;

// Too common to say anything about an article.
const IGNORED = new Set(
  "a an and as at by for from in into is of on or the to with".split(" "),
);

// Lower-case words without accents. Any kind of hyphen or apostrophe parts two
// words.
function splitWords(text: string) {
  const words =
    text
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? [];

  // "policies" as "policy", in the search and the article alike. Cutting the
  // ending off instead would let "policies" find "police".
  return words.map((word) =>
    word.length > 4 && word.endsWith("ies") ? `${word.slice(0, -3)}y` : word,
  );
}

// Without a plural's ending, so that "networks" finds "network". Words are
// compared by how they begin, so the singular finds the plural anyway.
function stem(word: string) {
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss")
    ? word.slice(0, -1)
    : word;
}

function searchWords(text: string) {
  return splitWords(text)
    .filter((word) => !IGNORED.has(word))
    .map(stem);
}

// Whether an article has all the words in its title, authors and year.
function hasEveryWord(words: string[], article: NormalizedArticleInput) {
  const present = [
    ...splitWords(article.title),
    ...article.authors.flatMap(splitWords),
    String(article.publicationDate?.getUTCFullYear() ?? ""),
  ];
  // "Elinor Ostrom" is also "E. Ostrom", as long as the surname was asked for
  // too.
  const initials = article.authors.flatMap((author) => {
    const names = splitWords(author);
    const surname = names.pop();
    return surname && words.some((word) => surname.startsWith(word))
      ? names.filter((name) => name.length === 1)
      : [];
  });

  return words.every(
    (word) =>
      present.some((other) => other.startsWith(word)) ||
      initials.includes(word[0]),
  );
}

// Those with no date come last; those of one date stay in the order they were
// in.
function newestFirst(found: FoundArticle[]) {
  const time = ({ article }: FoundArticle) =>
    article.publicationDate?.getTime() ?? Number.NEGATIVE_INFINITY;

  return [...found].sort((left, right) =>
    time(left) === time(right) ? 0 : time(right) - time(left),
  );
}

export type FoundArticle = {
  journalId: string;
  article: NormalizedArticleInput;
};

export function journalIssns(
  journal: Pick<Journal, "issnElectronic" | "issnPrint">,
) {
  return [journal.issnElectronic, journal.issnPrint]
    .filter((issn): issn is string => Boolean(issn))
    .map((issn) => issn.toUpperCase());
}

// Crossref also returns articles with only some of the words, hundreds of them.
// By date those would bury the good ones, so only articles with every word are
// kept, and then the newest come first. With none, `isExact` is false and these
// are the closest.
export async function searchCrossref(text: string, journals: Journal[]) {
  const words = searchWords(text);
  // Crossref takes several ISSNs as "any of these".
  const params = new URLSearchParams({
    filter: [
      ...journals.flatMap(journalIssns).map((issn) => `issn:${issn}`),
      "type:journal-article",
    ].join(","),
    "query.bibliographic": text,
    rows: String(MOST_MATCHES),
    select: "DOI,title,abstract,author,URL,link,published,issued,ISSN",
  });

  // With one word there are no better and worse matches, so the newest are
  // asked for.
  if (words.length === 1) {
    params.set("sort", "published");
    params.set("order", "desc");
  }

  const ask = () =>
    fetch(`https://api.crossref.org/works?${params}`, {
      headers: {
        Accept: "application/json",
        "User-Agent": "literature-access-app/0.1",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

  let response = await ask();

  // Crossref turns away a second request made at the same moment, by a refresh
  // say, and has the odd bad moment of its own. One more try usually does it.
  if (response.status === 429 || response.status >= 500) {
    await new Promise((resolve) => setTimeout(resolve, 2_000));
    response = await ask();
  }

  if (!response.ok) {
    throw new Error(`Crossref returned HTTP ${response.status}`);
  }

  const payload = (await response.json()) as CrossrefPayload;
  const found: FoundArticle[] = [];

  for (const work of crossrefWorksFrom(payload)) {
    const own = new Set((work.ISSN ?? []).map((issn) => issn.toUpperCase()));

    for (const journal of journals) {
      const issn = journalIssns(journal).find((value) => own.has(value));

      if (issn) {
        found.push({
          journalId: journal.id,
          article: articleFromCrossrefWork(journal.id, issn, work, null),
        });
        break;
      }
    }
  }

  const exact = found.filter(({ article }) => hasEveryWord(words, article));

  return exact.length === 0 && words.length > 1
    ? { found: newestFirst(found.slice(0, CLOSEST)), isExact: false }
    : { found: newestFirst(exact), isExact: true };
}
