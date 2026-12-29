"use client";

import { useEffect } from "react";

import { markViewedAction } from "@/app/actions";

// Marks an article read once its page is actually on screen. Done here rather
// than while the page renders on the server, where a prefetch would count too.
export function MarkViewed({ articleId }: { articleId: string }) {
  useEffect(() => {
    void markViewedAction(articleId);
  }, [articleId]);

  return null;
}
