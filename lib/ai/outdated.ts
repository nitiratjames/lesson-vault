import { eq, and, desc } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { notes, outdatedFlags, type Source, type SourceUpdate } from "@/lib/db/schema";
import { runAi } from "./runner";
import { AiNotConfiguredError } from "./router";
import { OUTDATED_PROMPT } from "./prompts";
import { recentUpdatesForSlug } from "@/lib/fetcher";

export type OutdatedDecision = {
  severity: "none" | "info" | "minor" | "major" | "breaking";
  summary: string;
  suggestedChange: string | null;
};

const SEVERITY_VALID = ["none", "info", "minor", "major", "breaking"] as const;

function parseDecision(raw: string): OutdatedDecision | null {
  const cleaned = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/```\s*$/, "")
    .trim();
  try {
    const obj = JSON.parse(cleaned) as Record<string, unknown>;
    const severity = String(obj.severity ?? "");
    if (!(SEVERITY_VALID as readonly string[]).includes(severity)) return null;
    const summary = typeof obj.summary === "string" ? obj.summary.slice(0, 200) : "";
    const suggested = typeof obj.suggestedChange === "string" ? obj.suggestedChange.slice(0, 600) : null;
    return {
      severity: severity as OutdatedDecision["severity"],
      summary,
      suggestedChange: severity === "none" ? null : suggested,
    };
  } catch {
    return null;
  }
}

function formatUpdates(groups: { source: Source; updates: SourceUpdate[] }[]): string {
  const lines: string[] = [];
  for (const g of groups) {
    lines.push(`## ${g.source.type}: ${g.source.identifier}`);
    for (const u of g.updates) {
      const when = u.publishedAt ? u.publishedAt.toISOString().slice(0, 10) : "unknown";
      lines.push(`- (${when}) ${u.title}${u.version ? ` [${u.version}]` : ""}`);
      if (u.body) {
        const trimmed = u.body.split("\n").slice(0, 8).join("\n").slice(0, 600);
        lines.push(`  ${trimmed.replace(/\n/g, "\n  ")}`);
      }
    }
    lines.push("");
  }
  return lines.join("\n");
}

export type CheckResult = {
  ok: boolean;
  reason?: "no-sources" | "no-updates" | "ai-failed";
  decision?: OutdatedDecision;
  flagId?: number;
  cacheHit?: boolean;
  costMicroUsd?: number;
  ms?: number;
};

export async function checkNoteOutdated(slug: string): Promise<CheckResult> {
  const note = await db.select().from(notes).where(eq(notes.slug, slug)).get();
  if (!note) return { ok: false, reason: "no-sources" };

  const groups = await recentUpdatesForSlug(slug);
  if (groups.length === 0) return { ok: false, reason: "no-updates" };

  let result;
  try {
    result = await runAi({
      task: "outdated-check",
      noteSlug: slug,
      system: OUTDATED_PROMPT.system,
      user: OUTDATED_PROMPT.user(note.title, note.body, formatUpdates(groups)),
      maxTokens: 400,
      temperature: 0.1,
    });
  } catch (err) {
    if (err instanceof AiNotConfiguredError) throw err;
    return { ok: false, reason: "ai-failed" };
  }

  const decision = parseDecision(result.output);
  if (!decision) return { ok: false, reason: "ai-failed" };

  if (decision.severity === "none") {
    return {
      ok: true,
      decision,
      cacheHit: result.cacheHit,
      costMicroUsd: result.costMicroUsd,
      ms: result.ms,
    };
  }

  const sourceId = groups[0].source.id;
  const sourceUpdateId = groups[0].updates[0]?.id ?? null;

  const existing = await db
    .select()
    .from(outdatedFlags)
    .where(
      and(
        eq(outdatedFlags.noteSlug, slug),
        eq(outdatedFlags.sourceId, sourceId),
        eq(outdatedFlags.status, "open"),
      ),
    )
    .orderBy(desc(outdatedFlags.createdAt))
    .limit(1)
    .all();

  let flagId: number;
  if (existing[0]) {
    await db
      .update(outdatedFlags)
      .set({
        severity: decision.severity,
        summary: decision.summary,
        suggestedChange: decision.suggestedChange,
        sourceUpdateId,
      })
      .where(eq(outdatedFlags.id, existing[0].id))
      .run();
    flagId = existing[0].id;
  } else {
    const inserted = await db
      .insert(outdatedFlags)
      .values({
        noteSlug: slug,
        sourceId,
        sourceUpdateId,
        severity: decision.severity,
        summary: decision.summary,
        suggestedChange: decision.suggestedChange,
        status: "open",
        createdAt: new Date(),
      })
      .returning({ id: outdatedFlags.id })
      .get();
    flagId = inserted.id;
  }

  return {
    ok: true,
    decision,
    flagId,
    cacheHit: result.cacheHit,
    costMicroUsd: result.costMicroUsd,
    ms: result.ms,
  };
}
