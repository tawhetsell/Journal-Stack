import { db } from "@/lib/db";
import {
  journalIssns,
  searchCrossref,
  type FoundArticle,
} from "@/lib/sources/article-search";
import { enrichWithOpenAlex } from "@/lib/sources/openalex";
import { normalizeDoi, safeHttpUrl, serializeAuthors } from "@/lib/utils";

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const MOST_REMEMBERED = 30;
// How many results are shown at first, and how many more each time.
const PAGE_SIZE = 20;

// The journals that can be searched: followed, with an ISSN, by title.
export async function getSearchableJournals() {
  const journals = await db.journal.findMany({
    where: { active: true, follow: { isNot: null } },
    orderBy: { title: "asc" },
  });

  return journals.filter((journal) => journalIssns(journal).length > 0);
}

type Results = Awaited<ReturnType<typeof searchCrossref>> & {
  at: number;
  // Where the first results are stored: those that have been shown.
  ids: string[];
};

// The page is drawn again whenever an article on it is saved, and Crossref
// takes a few seconds, so its answers are kept in memory for an hour.
const remembered = new Map<string, Results>();

// Keeps what a search returned, so that its articles can be opened and saved
// like any other, and gives their ids in the order found. An article already
// stored stays as it is.
async function keep(found: FoundArticle[]) {
  const ids: string[] = [];

  for (const { journalId, article } of found) {
    const doi = normalizeDoi(article.doi);
    const existing = await db.article.findFirst({
      where: {
        OR: [{ sourceId: article.sourceId }, ...(doi ? [{ doi }] : [])],
      },
      select: { id: true, fromSearch: true },
    });

    if (existing) {
      if (existing.fromSearch) {
        // Found again today, so it is not yet due to be cleared.
        await db.article.update({
          where: { id: existing.id },
          data: { updatedAt: new Date() },
        });
      }
      ids.push(existing.id);
      continue;
    }

    const created = await db.article.create({
      data: {
        journalId,
        sourceId: article.sourceId,
        doi,
        title: article.title,
        abstract: article.abstract,
        publicationDate: article.publicationDate,
        authorsJson: serializeAuthors(article.authors),
        publisherLandingUrl: safeHttpUrl(article.publisherLandingUrl),
        openAccessUrl: safeHttpUrl(article.openAccessUrl),
        directPdfUrl: safeHttpUrl(article.directPdfUrl),
        sourcePayload: article.sourcePayload,
        fromSearch: true,
      },
      select: { id: true },
    });
    ids.push(created.id);
  }

  return ids;
}

// Results nobody saved are cleared after a day.
function clearOldResults() {
  return db.article.deleteMany({
    where: {
      fromSearch: true,
      savedArticle: null,
      updatedAt: { lt: new Date(Date.now() - DAY_MS) },
    },
  });
}

type SearchableJournals = Awaited<ReturnType<typeof getSearchableJournals>>;

async function getResults(words: string, journals: SearchableJournals) {
  const key = JSON.stringify([
    words.toLowerCase(),
    journals.map((journal) => [journal.id, ...journalIssns(journal)]),
  ]);
  const known = remembered.get(key);

  if (known && Date.now() - known.at < HOUR_MS) {
    return known;
  }

  const answer = await searchCrossref(words, journals);
  await clearOldResults();
  const results: Results = { ...answer, at: Date.now(), ids: [] };

  remembered.delete(key);
  remembered.set(key, results);
  if (remembered.size > MOST_REMEMBERED) {
    remembered.delete(remembered.keys().next().value!);
  }

  return results;
}

// The first `pages` pages of results, newest first.
export async function searchArticles(
  words: string,
  journals: SearchableJournals,
  pages: number,
) {
  const results = await getResults(words, journals);
  const shown = pages * PAGE_SIZE;

  // Only what is shown is stored.
  if (results.ids.length < Math.min(shown, results.found.length)) {
    results.ids = await keep(results.found.slice(0, shown));
  }

  const ids = [...new Set(results.ids.slice(0, shown))];
  const articles = await db.article.findMany({
    where: { id: { in: ids } },
    include: { journal: true, savedArticle: true },
  });
  const byId = new Map(articles.map((article) => [article.id, article]));

  return {
    articles: ids.flatMap((id) => byId.get(id) ?? []),
    total: results.found.length,
    isExact: results.isExact,
    hasMore: shown < results.found.length,
  };
}

// Results already looked up at OpenAlex since the app started.
const completed = new Set<string>();

// Adds the abstracts and open access links OpenAlex has. It takes a few
// seconds, so the results are shown first and this follows. Says whether
// anything was added.
export async function completeResults(ids: string[]) {
  const articles = await db.article.findMany({
    where: { id: { in: ids.filter((id) => !completed.has(id)) }, fromSearch: true },
  });

  const changes = await Promise.all(
    articles.map(async (article) => {
      completed.add(article.id);
      const answer = await enrichWithOpenAlex(article.doi).catch(() => null);
      const data = {
        abstract: article.abstract ?? answer?.abstract,
        openAccessUrl: article.openAccessUrl ?? answer?.openAccessUrl,
        directPdfUrl: article.directPdfUrl ?? answer?.directPdfUrl,
      };

      if (
        !answer ||
        (data.abstract === article.abstract &&
          data.openAccessUrl === article.openAccessUrl &&
          data.directPdfUrl === article.directPdfUrl)
      ) {
        return false;
      }

      // updateMany does not throw when the article has gone meanwhile.
      await db.article.updateMany({ where: { id: article.id }, data });
      return true;
    }),
  );

  return changes.some(Boolean);
}
