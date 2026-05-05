import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { notes } from "@/lib/db/schema";
import { runAi } from "@/lib/ai/runner";
import { AiNotConfiguredError } from "@/lib/ai/router";
import { TRANSLATE_PROMPT } from "@/lib/ai/prompts";
import { VAULT_DIR } from "@/lib/vault/paths";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({
  slug: z.string().min(1).max(500),
  target: z.enum(["th", "en"]),
  write: z.boolean().optional(),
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

  const absPath = path.join(VAULT_DIR, note.path);
  const raw = await fs.readFile(absPath, "utf8");

  try {
    const result = await runAi({
      task: "translate",
      noteSlug: note.slug,
      system: TRANSLATE_PROMPT.system(body.target),
      user: TRANSLATE_PROMPT.user(raw),
      maxTokens: 4000,
    });

    let writtenPath: string | null = null;
    if (body.write) {
      const dir = path.dirname(absPath);
      const base = path.basename(absPath, ".md");
      const targetName = `${base}.${body.target}.md`;
      const target = path.join(dir, targetName);
      await fs.writeFile(target, result.output, "utf8");
      writtenPath = path.relative(VAULT_DIR, target);
    }

    return NextResponse.json({
      translation: result.output,
      target: body.target,
      writtenPath,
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
