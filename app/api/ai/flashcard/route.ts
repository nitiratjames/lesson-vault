import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { notes } from "@/lib/db/schema";
import { runAi } from "@/lib/ai/runner";
import { AiNotConfiguredError } from "@/lib/ai/router";
import { FLASHCARD_PROMPT } from "@/lib/ai/prompts";
import { createCards, listCardsForNote } from "@/lib/srs/flashcards";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const generateSchema = z.object({
  slug: z.string().min(1).max(500),
});

const applySchema = z.object({
  slug: z.string().min(1).max(500),
  cards: z
    .array(
      z.object({
        q: z.string().min(1).max(500),
        a: z.string().min(1).max(2000),
      }),
    )
    .min(1)
    .max(20),
});

function parseCards(raw: string): Array<{ q: string; a: string }> {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/, "")
    .trim();
  try {
    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item): Array<{ q: string; a: string }> => {
      if (!item || typeof item !== "object") return [];
      const obj = item as Record<string, unknown>;
      const q = typeof obj.q === "string" ? obj.q.trim() : "";
      const a = typeof obj.a === "string" ? obj.a.trim() : "";
      if (!q || !a) return [];
      return [{ q, a }];
    });
  } catch {
    return [];
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const apply = applySchema.safeParse(body);
  if (apply.success) {
    const note = await db.select().from(notes).where(eq(notes.slug, apply.data.slug)).get();
    if (!note) return NextResponse.json({ error: "Note not found" }, { status: 404 });
    const created = await createCards(
      apply.data.cards.map((c) => ({
        noteSlug: note.slug,
        question: c.q,
        answer: c.a,
        source: "ai",
      })),
    );
    return NextResponse.json({ created });
  }

  const gen = generateSchema.safeParse(body);
  if (!gen.success) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const note = await db.select().from(notes).where(eq(notes.slug, gen.data.slug)).get();
  if (!note) return NextResponse.json({ error: "Note not found" }, { status: 404 });

  try {
    const result = await runAi({
      task: "flashcard",
      noteSlug: note.slug,
      system: FLASHCARD_PROMPT.system,
      user: FLASHCARD_PROMPT.user(note.title, note.body),
      maxTokens: 1500,
    });

    const cards = parseCards(result.output);
    const existing = await listCardsForNote(note.slug);
    const existingQs = new Set(existing.map((c) => c.question.trim().toLowerCase()));
    const fresh = cards.filter((c) => !existingQs.has(c.q.trim().toLowerCase()));

    return NextResponse.json({
      cards: fresh,
      duplicates: cards.length - fresh.length,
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
