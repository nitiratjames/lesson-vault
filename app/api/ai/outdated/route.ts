import { NextResponse } from "next/server";
import { z } from "zod";
import { isNotNull } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { notes } from "@/lib/db/schema";
import { checkNoteOutdated } from "@/lib/ai/outdated";
import { AiNotConfiguredError } from "@/lib/ai/router";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const oneSchema = z.object({ slug: z.string().min(1).max(500) });
const allSchema = z.object({ all: z.literal(true) });

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  try {
    const one = oneSchema.safeParse(body);
    if (one.success) {
      const r = await checkNoteOutdated(one.data.slug);
      return NextResponse.json(r);
    }
    const all = allSchema.safeParse(body);
    if (all.success) {
      const rows = await db
        .select({ slug: notes.slug })
        .from(notes)
        .where(isNotNull(notes.frontmatter))
        .all();
      const out = [];
      for (const r of rows) {
        const result = await checkNoteOutdated(r.slug);
        if (result.ok && result.decision && result.decision.severity !== "none") {
          out.push({ slug: r.slug, ...result });
        }
      }
      return NextResponse.json({ ran: rows.length, flags: out.length, items: out });
    }
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      return NextResponse.json(
        { error: `${err.provider} API key not configured.` },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 },
    );
  }
}
