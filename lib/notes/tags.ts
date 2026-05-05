import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { notes, noteTags } from "@/lib/db/schema";

export type TagSummary = {
  tag: string;
  count: number;
};

export async function listTags(): Promise<TagSummary[]> {
  const rows = await db
    .select({ tag: noteTags.tag, count: sql<number>`count(*)` })
    .from(noteTags)
    .groupBy(noteTags.tag)
    .all();
  return rows
    .map((r) => ({ tag: r.tag, count: Number(r.count) }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

export type TaggedNote = {
  slug: string;
  title: string;
  tags: string[];
  updatedAt: Date;
};

export async function notesByTag(tag: string): Promise<TaggedNote[]> {
  const noteRows = await db
    .select({
      id: notes.id,
      slug: notes.slug,
      title: notes.title,
      updatedAt: notes.updatedAt,
    })
    .from(noteTags)
    .innerJoin(notes, eq(noteTags.noteId, notes.id))
    .where(eq(noteTags.tag, tag))
    .orderBy(notes.updatedAt)
    .all();

  if (noteRows.length === 0) return [];

  const allTagRows = await db.select().from(noteTags).all();
  const tagsById = new Map<number, string[]>();
  for (const r of allTagRows) {
    const arr = tagsById.get(r.noteId) ?? [];
    arr.push(r.tag);
    tagsById.set(r.noteId, arr);
  }

  return noteRows
    .map((r) => ({
      slug: r.slug,
      title: r.title,
      tags: tagsById.get(r.id) ?? [],
      updatedAt: r.updatedAt,
    }))
    .reverse();
}
