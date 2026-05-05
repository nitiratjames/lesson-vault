import { eq, desc, sql, and } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { outdatedFlags, sources, sourceUpdates, notes, type Source, type SourceUpdate } from "@/lib/db/schema";

export type InboxItem = {
  id: number;
  noteSlug: string;
  noteTitle: string;
  severity: "info" | "minor" | "major" | "breaking";
  summary: string;
  suggestedChange: string | null;
  status: "open" | "acknowledged" | "dismissed";
  source: Source;
  update: SourceUpdate | null;
  createdAt: Date;
};

export async function listInbox(status: "open" | "all" = "open"): Promise<InboxItem[]> {
  const where =
    status === "open"
      ? eq(outdatedFlags.status, "open")
      : sql`1=1`;

  const rows = await db
    .select()
    .from(outdatedFlags)
    .where(where)
    .orderBy(desc(outdatedFlags.createdAt))
    .all();

  if (rows.length === 0) return [];

  const noteRows = await db
    .select({ slug: notes.slug, title: notes.title })
    .from(notes)
    .all();
  const titleBySlug = new Map(noteRows.map((n) => [n.slug, n.title]));

  const out: InboxItem[] = [];
  for (const r of rows) {
    const src = await db.select().from(sources).where(eq(sources.id, r.sourceId)).get();
    if (!src) continue;
    const upd = r.sourceUpdateId
      ? (await db
          .select()
          .from(sourceUpdates)
          .where(eq(sourceUpdates.id, r.sourceUpdateId))
          .get()) ?? null
      : null;
    out.push({
      id: r.id,
      noteSlug: r.noteSlug,
      noteTitle: titleBySlug.get(r.noteSlug) ?? r.noteSlug,
      severity: r.severity as InboxItem["severity"],
      summary: r.summary,
      suggestedChange: r.suggestedChange,
      status: r.status,
      source: src,
      update: upd,
      createdAt: r.createdAt,
    });
  }
  return out;
}

export async function inboxOpenCount(): Promise<number> {
  try {
    const [{ c }] = await db
      .select({ c: sql<number>`count(*)` })
      .from(outdatedFlags)
      .where(and(eq(outdatedFlags.status, "open")))
      .all();
    return Number(c ?? 0);
  } catch {
    return 0;
  }
}
