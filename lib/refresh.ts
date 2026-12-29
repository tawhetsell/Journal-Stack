import { db } from "@/lib/db";
import { fetchArticlesFromCrossref } from "@/lib/sources/crossref";
import { enrichWithOpenAlex } from "@/lib/sources/openalex";
import { fetchArticlesFromRss } from "@/lib/sources/rss";
import type { NormalizedArticleInput, SourceJournal } from "@/lib/types";
import { normalizeDoi, safeHttpUrl, serializeAuthors } from "@/lib/utils";

async function fetchFromSource(journal: SourceJournal) {
  if (journal.sourceType === "crossref") {
    return fetchArticlesFromCrossref(journal);
  }

  return fetchArticlesFromRss(journal);
}

// Exported so the insert-or-update rules can be run over sample articles
// (scripts/export-fixtures.ts).
export async function upsertArticle(
  journalId: string,
  article: NormalizedArticleInput,
) {
  const normalizedDoi = normalizeDoi(article.doi);
  const existing = await db.article.findFirst({
    where: {
      OR: [
        { sourceId: article.sourceId },
        ...(normalizedDoi ? [{ doi: normalizedDoi }] : []),
      ],
    },
  });

  const data = {
    journalId,
    sourceId: article.sourceId,
    doi: normalizedDoi,
    title: article.title,
    abstract: article.abstract,
    publicationDate: article.publicationDate,
    authorsJson: serializeAuthors(article.authors),
    publisherLandingUrl: safeHttpUrl(article.publisherLandingUrl),
    openAccessUrl: safeHttpUrl(article.openAccessUrl),
    directPdfUrl: safeHttpUrl(article.directPdfUrl),
    sourcePayload: article.sourcePayload,
    fromSearch: false,
  };

  if (!existing) {
    await db.article.create({ data });
    return "created";
  }

  // Enrichment is best-effort: a failed OpenAlex call or a thinner feed item
  // must not blank out metadata an earlier refresh already captured.
  await db.article.update({
    where: { id: existing.id },
    data: {
      ...data,
      abstract: data.abstract ?? existing.abstract,
      publicationDate: data.publicationDate ?? existing.publicationDate,
      authorsJson:
        article.authors.length > 0 ? data.authorsJson : existing.authorsJson,
      publisherLandingUrl:
        data.publisherLandingUrl ?? safeHttpUrl(existing.publisherLandingUrl),
      openAccessUrl: data.openAccessUrl ?? safeHttpUrl(existing.openAccessUrl),
      directPdfUrl: data.directPdfUrl ?? safeHttpUrl(existing.directPdfUrl),
    },
  });

  // Until now it was only a search result, so to the lists it is new.
  return existing.fromSearch ? "created" : "updated";
}

export type JournalRefreshResult = {
  journalId: string;
  title: string;
  created: number;
  updated: number;
  total: number;
  error?: string;
};

export async function refreshJournal(journalId: string) {
  const journal = await db.journal.findUnique({
    where: { id: journalId },
  });

  if (!journal) {
    throw new Error("Journal not found");
  }

  const items = await fetchFromSource(journal);
  let created = 0;
  let updated = 0;

  for (const item of items) {
    if (!item.sourceId) {
      continue;
    }

    const outcome = await upsertArticle(journal.id, item);
    if (outcome === "created") {
      created += 1;
    } else {
      updated += 1;
    }
  }

  return {
    journalId,
    created,
    updated,
    total: items.length,
  };
}

export async function refreshFollowedJournals(journalId?: string) {
  const journals = await db.journal.findMany({
    where: journalId
      ? { id: journalId }
      : {
          follow: {
            isNot: null,
          },
          active: true,
        },
    orderBy: { title: "asc" },
  });

  const results: JournalRefreshResult[] = [];

  for (const journal of journals) {
    try {
      results.push({
        title: journal.title,
        ...(await refreshJournal(journal.id)),
      });
    } catch (error) {
      results.push({
        journalId: journal.id,
        title: journal.title,
        created: 0,
        updated: 0,
        total: 0,
        error: error instanceof Error ? error.message : "Refresh failed",
      });
    }
  }

  return {
    refreshedJournals: journals.length,
    results,
  };
}

export async function backfillArticleOpenAccess(articleId: string) {
  const article = await db.article.findUnique({ where: { id: articleId } });

  if (!article?.doi) {
    return null;
  }

  const enrichment = await enrichWithOpenAlex(article.doi);

  if (!enrichment) {
    return null;
  }

  return db.article.update({
    where: { id: article.id },
    data: {
      openAccessUrl:
        safeHttpUrl(article.openAccessUrl) ?? enrichment.openAccessUrl,
      directPdfUrl: safeHttpUrl(article.directPdfUrl) ?? enrichment.directPdfUrl,
      publisherLandingUrl:
        safeHttpUrl(article.publisherLandingUrl) ??
        enrichment.publisherLandingUrl,
    },
  });
}
