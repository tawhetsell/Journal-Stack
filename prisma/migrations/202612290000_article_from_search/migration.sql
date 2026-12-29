-- Set on an article the Search page found and no refresh has returned. It is left out of Articles
-- and the counts, and removed after a day unless it was saved.
ALTER TABLE "Article" ADD COLUMN "fromSearch" BOOLEAN NOT NULL DEFAULT false;
