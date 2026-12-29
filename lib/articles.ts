import type { Prisma } from "@prisma/client";

import { db } from "@/lib/db";

export type FeedSort = "recent" | "unread";
export type SavedSort = "recent" | "unread";

// How many a list shows at first, and how many more each time. Article View is
// one flat list; Journal View counts per journal, so a busy journal cannot
// crowd out a quiet one.
export const ARTICLE_VIEW_LIMIT = 80;
export const PER_JOURNAL_LIMIT = 20;

type SortableArticle = {
  publicationDate: Date | null;
  createdAt: Date;
  viewedAt: Date | null;
};

// An article is read once its page or one of its links has been opened.
export function isRead(article: { viewedAt: Date | null }) {
  return article.viewedAt !== null;
}

function compareArticleDates(left: SortableArticle, right: SortableArticle) {
  const leftDate = left.publicationDate ?? left.createdAt;
  const rightDate = right.publicationDate ?? right.createdAt;

  return rightDate.getTime() - leftDate.getTime();
}

function compareArticles(sortBy: FeedSort) {
  return (left: SortableArticle, right: SortableArticle) => {
    if (sortBy === "unread" && isRead(left) !== isRead(right)) {
      return isRead(left) ? 1 : -1;
    }

    return compareArticleDates(left, right);
  };
}

// The database picks which rows make the cut, so "Unread First" keeps every
// unread article in the list before any read one. Unread rows have no
// viewedAt, and nulls come first.
function feedOrder(sortBy: FeedSort): Prisma.ArticleOrderByWithRelationInput[] {
  const byDate: Prisma.ArticleOrderByWithRelationInput[] = [
    { publicationDate: "desc" },
    { createdAt: "desc" },
  ];

  return sortBy === "unread"
    ? [{ viewedAt: { sort: "asc", nulls: "first" } }, ...byDate]
    : byDate;
}

const inFeed = {
  fromSearch: false,
  journal: { follow: { isNot: null } },
} satisfies Prisma.ArticleWhereInput;

export function countFeedArticles() {
  return db.article.count({ where: inFeed });
}

export async function getFeedArticles(
  sortBy: FeedSort = "recent",
  limit = ARTICLE_VIEW_LIMIT,
) {
  const articles = await db.article.findMany({
    where: inFeed,
    include: {
      journal: true,
      savedArticle: true,
    },
    orderBy: feedOrder(sortBy),
    take: limit,
  });

  return articles.sort(compareArticles(sortBy));
}

export async function getFeedJournalGroups(
  sortBy: FeedSort = "recent",
  limit = PER_JOURNAL_LIMIT,
) {
  const journals = await db.journal.findMany({
    where: {
      follow: {
        isNot: null,
      },
    },
    include: {
      _count: {
        select: {
          articles: { where: { fromSearch: false } },
        },
      },
      articles: {
        where: { fromSearch: false },
        include: {
          savedArticle: true,
        },
        orderBy: feedOrder(sortBy),
        take: limit,
      },
    },
  });

  const compare = compareArticles(sortBy);

  return journals
    .filter((journal) => journal.articles.length > 0)
    .map(({ articles, _count, ...journal }) => ({
      journalId: journal.id,
      journalTitle: journal.title,
      totalArticles: _count.articles,
      articles: articles
        .map((article) => ({ ...article, journal }))
        .sort(compare),
    }))
    .sort((left, right) => compare(left.articles[0], right.articles[0]));
}

// The most recently saved first, or the unread ones ahead of the read ones with
// each group still in that order.
export async function getSavedArticles(sortBy: SavedSort = "recent") {
  const saved = await db.savedArticle.findMany({
    include: {
      article: {
        include: {
          journal: true,
        },
      },
    },
    orderBy: [{ openedAt: "desc" }, { savedAt: "desc" }],
  });

  return sortBy === "unread"
    ? [
        ...saved.filter(({ article }) => !isRead(article)),
        ...saved.filter(({ article }) => isRead(article)),
      ]
    : saved;
}

export async function getArticleById(id: string) {
  return db.article.findUnique({
    where: { id },
    include: {
      journal: true,
      savedArticle: true,
    },
  });
}
