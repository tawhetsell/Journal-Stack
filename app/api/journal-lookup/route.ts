import { NextResponse } from "next/server";
import Parser from "rss-parser";

import { findJournals, otherIssns } from "@/lib/sources/title-search";
import { FETCH_TIMEOUT_MS, safeHttpUrl } from "@/lib/utils";

export const runtime = "nodejs";

const parser = new Parser();

type CrossrefJournal = {
  title?: string;
  publisher?: string;
  "issn-type"?: Array<{ value?: string; type?: string }>;
};

async function lookupCrossref(issn: string) {
  const response = await fetch(
    `https://api.crossref.org/journals/${encodeURIComponent(issn)}`,
    {
      headers: { "User-Agent": "literature-access-app/0.1" },
      cache: "no-store",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    },
  );

  // Crossref being down or busy is not the same as not having the journal.
  if (response.status === 429 || response.status >= 500) {
    throw new Error(`Crossref answered ${response.status}`);
  }

  if (!response.ok) {
    return NextResponse.json(
      { error: "No journal found for that ISSN." },
      { status: 404 },
    );
  }

  const payload = (await response.json()) as { message?: CrossrefJournal };
  const message = payload.message ?? {};
  const issnTypes = message["issn-type"] ?? [];

  return NextResponse.json({
    title: message.title ?? null,
    publisher: message.publisher ?? null,
    issnPrint: issnTypes.find((i) => i.type === "print")?.value ?? null,
    issnElectronic: issnTypes.find((i) => i.type === "electronic")?.value ?? null,
  });
}

// A journal picked from the title search: try its other ISSNs too.
async function lookupPicked(issn: string) {
  let answer = await lookupCrossref(issn);
  if (answer.status === 404) {
    for (const other of await otherIssns(issn)) {
      answer = await lookupCrossref(other);
      if (answer.status !== 404) {
        break;
      }
    }
  }

  return answer.status === 404
    ? NextResponse.json(
        {
          error:
            "Crossref does not carry this journal. Choose RSS feed and paste the address of its feed.",
        },
        { status: 404 },
      )
    : answer;
}

async function lookupRss(feedUrl: string) {
  if (!safeHttpUrl(feedUrl)) {
    return NextResponse.json(
      { error: "RSS URL must start with http:// or https://." },
      { status: 400 },
    );
  }

  const response = await fetch(feedUrl, {
    headers: {
      Accept: "application/rss+xml, application/xml, text/xml;q=0.9",
      "User-Agent": "literature-access-app/0.1",
    },
    cache: "no-store",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    return NextResponse.json(
      { error: "Could not fetch that RSS URL." },
      { status: 404 },
    );
  }

  const xml = await response.text();
  const feed = await parser.parseString(xml);

  return NextResponse.json({
    title: feed.title ?? null,
    homepageUrl: safeHttpUrl(feed.link),
  });
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const type = url.searchParams.get("type");

  if (type === "title") {
    try {
      const matches = await findJournals(
        url.searchParams.get("title") ?? "",
        url.searchParams.get("wide") === "1",
      );
      return NextResponse.json({ matches });
    } catch {
      return NextResponse.json(
        {
          error:
            "The search did not work. Try again, or fill in the form yourself.",
        },
        { status: 422 },
      );
    }
  }

  try {
    if (type === "picked") {
      return await lookupPicked(url.searchParams.get("issn")?.trim() ?? "");
    }

    if (type === "crossref") {
      const issn = url.searchParams.get("issn")?.trim();
      if (!issn) {
        return NextResponse.json({ error: "Enter an ISSN first." }, { status: 400 });
      }
      return await lookupCrossref(issn);
    }

    const feedUrl = url.searchParams.get("url")?.trim();
    if (!feedUrl) {
      return NextResponse.json({ error: "Enter an RSS URL first." }, { status: 400 });
    }
    return await lookupRss(feedUrl);
  } catch {
    return NextResponse.json(
      { error: "Lookup failed. Check the URL or ISSN and try again." },
      { status: 422 },
    );
  }
}
