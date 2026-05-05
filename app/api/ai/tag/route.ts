import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { notes, noteTags } from "@/lib/db/schema";
import { runAi } from "@/lib/ai/runner";
import { AiNotConfiguredError } from "@/lib/ai/router";
import { TAG_PROMPT } from "@/lib/ai/prompts";
import { updateNoteFrontmatter } from "@/lib/vault/writeFrontmatter";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({
  slug: z.string().min(1).max(500),
  apply: z.array(z.string()).optional(),
});

const TAG_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;

function parseTagList(raw: string): string[] {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/, "")
    .trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((v): v is string => typeof v === "string")
      .map((v) => v.trim().toLowerCase().replace(/\s+/g, "-"))
      .filter((v) => TAG_RE.test(v));
  } catch {
    return [];
  }
}

export async function POST(request: Request) {
  let body: z.infer<typeof bodySchema>;
  try {
    body = bodySchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const note = await db.select().from(notes).where(eq(notes.slug, body.slug)).get();
  if (!note) {
    return NextResponse.json({ error: "Note not found" }, { status: 404 });
  }

  if (body.apply) {
    const cleanedApply = body.apply
      .map((t) => t.trim().toLowerCase().replace(/\s+/g, "-"))
      .filter((t) => TAG_RE.test(t));
    const unique = Array.from(new Set(cleanedApply));
    await updateNoteFrontmatter(note.slug, (fm) => {
      const prev = Array.isArray(fm.tags) ? (fm.tags as string[]) : [];
      const merged = Array.from(new Set([...prev, ...unique]));
      return { ...fm, tags: merged };
    });
    return NextResponse.json({ applied: unique });
  }

  const existing = await db.selectDistinct({ tag: noteTags.tag }).from(noteTags).all();

  try {
    const result = await runAi({
      task: "auto-tag",
      noteSlug: note.slug,
      system: TAG_PROMPT.system,
      user: TAG_PROMPT.user(note.title, note.body, existing.map((r) => r.tag)),
      maxTokens: 100,
    });

    const noteCurrent = Array.isArray(note.frontmatter?.tags)
      ? (note.frontmatter.tags as string[])
      : [];
    const suggested = parseTagList(result.output);
    const newOnes = suggested.filter((t) => !noteCurrent.includes(t));

    return NextResponse.json({
      suggested,
      new: newOnes,
      current: noteCurrent,
      cacheHit: result.cacheHit,
      model: result.model,
      costMicroUsd: result.costMicroUsd,
      ms: result.ms,
    });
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
