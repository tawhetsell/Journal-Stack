import { NextResponse } from "next/server";
import { z } from "zod";

import { completeResults } from "@/lib/article-search";

export const runtime = "nodejs";

const bodySchema = z.object({ ids: z.array(z.string()).max(1000) });

export async function POST(request: Request) {
  const body = bodySchema.safeParse(await request.json().catch(() => null));

  if (!body.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  return NextResponse.json({ changed: await completeResults(body.data.ids) });
}
