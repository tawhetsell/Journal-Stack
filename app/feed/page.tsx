import { AppShell } from "@/components/app-shell";
import { ArticleCard } from "@/components/article-card";
import { LocalStats } from "@/components/local-stats";
import { RefreshButton } from "@/components/refresh-button";
import { SegmentedSwitch } from "@/components/segmented-switch";
import { ShowMore } from "@/components/show-more";
import {
  ARTICLE_VIEW_LIMIT,
  PER_JOURNAL_LIMIT,
  countFeedArticles,
  getFeedArticles,
  getFeedJournalGroups,
  type FeedSort,
} from "@/lib/articles";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

type FeedPageProps = {
  searchParams: Promise<{
    view?: string | string[];
    sort?: string | string[];
    show?: string | string[];
  }>;
};

function getSingleQueryValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

// Articles and Recent are the defaults, so they leave the address bare.
function buildFeedHref(
  view: "journals" | "articles",
  sort: FeedSort,
  show?: number,
) {
  const params = new URLSearchParams();

  if (view === "journals") {
    params.set("view", "journals");
  }

  if (sort === "unread") {
    params.set("sort", "unread");
  }

  if (show) {
    params.set("show", String(show));
  }

  const query = params.toString();
  return query ? `/feed?${query}` : "/feed";
}

export default async function FeedPage({ searchParams }: FeedPageProps) {
  const query = await searchParams;
  const viewParam = getSingleQueryValue(query.view);
  const sortParam = getSingleQueryValue(query.sort);
  const groupedView = viewParam === "journals";
  const sortBy: FeedSort = sortParam === "unread" ? "unread" : "recent";
  const view = groupedView ? "journals" : "articles";
  // Each view has its own query: Journal View takes the top articles per
  // journal, Article View the top articles overall.
  const step = groupedView ? PER_JOURNAL_LIMIT : ARTICLE_VIEW_LIMIT;
  const show = Math.max(
    Number.parseInt(getSingleQueryValue(query.show) ?? "", 10) || step,
    step,
  );
  const journalGroups = groupedView
    ? await getFeedJournalGroups(sortBy, show)
    : [];
  const [articles, totalArticles] = groupedView
    ? [[], 0]
    : await Promise.all([getFeedArticles(sortBy, show), countFeedArticles()]);
  const showMore = (
    <ShowMore href={buildFeedHref(view, sortBy, show + step)} />
  );
  const hasArticles = groupedView
    ? journalGroups.length > 0
    : articles.length > 0;

  return (
    <AppShell
      title="Articles"
      description={site.tagline}
      descriptionProminent
      headerAside={<LocalStats />}
    >
      <div className="space-y-4">
        <section className="card-surface rounded-[1.75rem] p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-3">
            <SegmentedSwitch
              label="Layout"
              options={[
                {
                  label: "Articles",
                  href: buildFeedHref("articles", sortBy),
                  selected: !groupedView,
                },
                {
                  label: "Journals",
                  href: buildFeedHref("journals", sortBy),
                  selected: groupedView,
                },
              ]}
            />
            <SegmentedSwitch
              label="Sort by"
              options={[
                {
                  label: "Recent",
                  href: buildFeedHref(view, "recent"),
                  selected: sortBy === "recent",
                },
                {
                  label: "Unread",
                  href: buildFeedHref(view, "unread"),
                  selected: sortBy === "unread",
                },
              ]}
            />
            {/* At the far end, with what it reports beside the switches */}
            <div className="ml-auto [&>form]:flex-row-reverse">
              <RefreshButton
                label="Refresh followed journals"
                className="rounded-full bg-accent-fill px-4 py-2 text-sm font-semibold text-on-accent hover:-translate-y-0.5 hover:bg-accent-fill-strong"
              />
            </div>
          </div>
        </section>
        {hasArticles ? (
          groupedView ? (
            journalGroups.map((group) => (
              <details
                key={group.journalId}
                className="card-surface rounded-[1.75rem] p-5 sm:p-6"
              >
                <summary className="cursor-pointer list-none">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <p className="text-xs uppercase tracking-[0.24em] text-muted">
                        Journal feed
                      </p>
                      <h2 className="display-title text-2xl text-foreground">
                        {group.journalTitle}
                      </h2>
                    </div>
                    <div className="rounded-full border border-line bg-surface-strong/70 px-4 py-2 text-sm font-semibold text-foreground">
                      {group.articles.length < group.totalArticles
                        ? `Latest ${group.articles.length} of ${group.totalArticles}`
                        : `${group.totalArticles} article${group.totalArticles === 1 ? "" : "s"}`}
                    </div>
                  </div>
                </summary>
                <div className="mt-5 space-y-4 border-t border-line pt-5">
                  {group.articles.map((article) => (
                    <ArticleCard key={article.id} article={article} />
                  ))}
                  {group.articles.length < group.totalArticles
                    ? showMore
                    : null}
                </div>
              </details>
            ))
          ) : (
            <>
              {articles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
              {articles.length < totalArticles ? showMore : null}
            </>
          )
        ) : (
          <div className="card-surface rounded-[1.75rem] p-8 prose-copy">
            <h2 className="display-title text-3xl text-foreground">
              No articles yet
            </h2>
            <p className="mt-3">
              Seed data creates journal records, not a fake inbox. Use the
              refresh button to pull live metadata from RSS or Crossref-backed
              sources, or add your own journals on the journals page.
            </p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
