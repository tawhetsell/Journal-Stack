import { AppShell } from "@/components/app-shell";
import { ArticleCard } from "@/components/article-card";
import { CompleteResults } from "@/components/complete-results";
import { LocalStats } from "@/components/local-stats";
import { SearchForm } from "@/components/search-form";
import { ShowMore } from "@/components/show-more";
import { getSearchableJournals, searchArticles } from "@/lib/article-search";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

type SearchPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const MOST_PAGES = 10;

function single(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const query = await searchParams;
  const words = single(query.q).trim();
  const pages = Math.min(
    Math.max(Number.parseInt(single(query.pages), 10) || 1, 1),
    MOST_PAGES,
  );
  const journals = await getSearchableJournals();
  // A journal no longer followed leaves the search on all of them.
  const journal = journals.find(({ id }) => id === single(query.journal));

  let results: Awaited<ReturnType<typeof searchArticles>> | null = null;
  let problem: string | null = null;

  if (journals.length === 0) {
    problem =
      "None of the journals you follow can be searched. Follow one that has an ISSN.";
  } else if (words) {
    try {
      results = await searchArticles(words, journal ? [journal] : journals, pages);
    } catch (error) {
      console.error("Search failed:", error);
      problem =
        "The search did not work. Check your connection and try again in a moment.";
    }
  }

  const moreParams = new URLSearchParams({ q: words });
  if (journal) {
    moreParams.set("journal", journal.id);
  }
  moreParams.set("pages", String(pages + 1));

  return (
    <AppShell
      title="Search"
      description={site.tagline}
      descriptionProminent
      headerAside={<LocalStats />}
    >
      <div className="space-y-4">
        <section className="card-surface space-y-3 rounded-[1.75rem] p-5">
          <SearchForm
            key={`${words}|${journal?.id ?? ""}`}
            words={words}
            journalId={journal?.id ?? ""}
            journals={journals.map(({ id, title }) => ({ id, title }))}
          />
          {problem ? (
            <p role="alert" className="text-sm text-danger">
              {problem}
            </p>
          ) : results ? (
            <p role="status" className="text-sm text-muted">
              {results.articles.length === 0
                ? "Nothing found. Try fewer or different words."
                : results.isExact
                  ? `${results.total} result${results.total === 1 ? "" : "s"}, newest first.`
                  : "No article has all those words. These are the closest, newest first."}
            </p>
          ) : null}
        </section>

        {results ? (
          <>
            {results.articles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
            {results.hasMore ? (
              <ShowMore href={`/search?${moreParams}`} />
            ) : null}
            <CompleteResults ids={results.articles.map(({ id }) => id)} />
          </>
        ) : problem ? null : (
          <div className="card-surface rounded-[1.75rem] p-8 prose-copy">
            <h2 className="display-title text-3xl text-foreground">
              Find older articles
            </h2>
            <p className="mt-3">
              Search everything your journals have published, not just what is
              new. Save the ones you want to keep; the rest are not added to
              Articles.
            </p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
