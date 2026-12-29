-- When an article was first read: its page opened, or one of its links. Unread First sorts on
-- it and read titles are greyed. Articles whose links were opened before this column existed
-- count as read from the first time that happened.
ALTER TABLE "Article" ADD COLUMN "viewedAt" DATETIME;

UPDATE "Article"
SET "viewedAt" = (
    SELECT MIN("attemptedAt") FROM "AccessAttempt"
    WHERE "AccessAttempt"."articleId" = "Article"."id"
)
WHERE EXISTS (
    SELECT 1 FROM "AccessAttempt" WHERE "AccessAttempt"."articleId" = "Article"."id"
);
