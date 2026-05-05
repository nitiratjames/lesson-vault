import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { notes } from "@/lib/db/schema";
import { runAi } from "@/lib/ai/runner";
import { AiNotConfiguredError } from "@/lib/ai/router";
import { SUMMARY_PROMPT } from "@/lib/ai/prompts";
import { updateNoteFrontmatter } from "@/lib/vault/writeFrontmatter";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({
  slug: z.string().min(1).max(500),
  apply: z.boolean().optional(),
});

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

  try {
    const result = await runAi({
      task: "summary",
      noteSlug: note.slug,
      system: SUMMARY_PROMPT.system,
      cachedSystem: undefined,
      user: SUMMARY_PROMPT.user(note.title, note.body),
      maxTokens: 200,
    });

    let applied = false;
    if (body.apply) {
      await updateNoteFrontmatter(note.slug, (fm) => ({ ...fm, summary: result.output.trim() }));
      applied = true;
    }

    return NextResponse.json({
      summary: result.output.trim(),
      cacheHit: result.cacheHit,
      model: result.model,
      costMicroUsd: result.costMicroUsd,
      ms: result.ms,
      applied,
    });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) {
      return NextResponse.json(
        { error: `${err.provider} API key not configured. Set ANTHROPIC_API_KEY in .env.local.` },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Unknown error" },
      { status: 500 },
    );
  }
}
