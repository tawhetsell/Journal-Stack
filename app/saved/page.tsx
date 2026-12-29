import { AppShell } from "@/components/app-shell";
import { ArticleCard } from "@/components/article-card";
import { LocalStats } from "@/components/local-stats";
import { SegmentedSwitch } from "@/components/segmented-switch";
import { getSavedArticles } from "@/lib/articles";
import { site } from "@/lib/site";

export const dynamic = "force-dynamic";

type SavedPageProps = {
  searchParams: Promise<{ sort?: string | string[] }>;
};

export default async function SavedPage({ searchParams }: SavedPageProps) {
  const sortBy = (await searchParams).sort === "unread" ? "unread" : "recent";
  const saved = await getSavedArticles(sortBy);

  return (
    <AppShell
      title="Saved"
      description={site.tagline}
      descriptionProminent
      headerAside={<LocalStats />}
    >
      <div className="space-y-4">
        {saved.length > 0 ? (
          <div className="card-surface flex flex-wrap gap-3 rounded-[1.75rem] p-5">
            <SegmentedSwitch
              label="Sort by"
              options={[
                {
                  label: "Recently Saved",
                  href: "/saved",
                  selected: sortBy === "recent",
                },
                {
                  label: "Unread First",
                  href: "/saved?sort=unread",
                  selected: sortBy === "unread",
                },
              ]}
            />
          </div>
        ) : null}

        {saved.length > 0 ? (
          saved.map(({ article, ...savedEntry }) => (
            <ArticleCard
              key={article.id}
              article={{ ...article, savedArticle: savedEntry }}
            />
          ))
        ) : (
          <div className="card-surface rounded-[1.75rem] p-8 prose-copy">
            <h2 className="display-title text-3xl text-foreground">
              Nothing saved yet
            </h2>
            <p className="mt-3">
              Save directly from Articles, Search or an article page when you
              want a lightweight reading queue.
            </p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
