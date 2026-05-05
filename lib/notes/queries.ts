import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { notes, noteTags, noteLinks } from "@/lib/db/schema";

export type NoteListItem = {
  slug: string;
  title: string;
  tags: string[];
  updatedAt: Date;
};

export async function listNotes(): Promise<NoteListItem[]> {
  const rows = await db
    .select({
      id: notes.id,
      slug: notes.slug,
      title: notes.title,
      updatedAt: notes.updatedAt,
    })
    .from(notes)
    .orderBy(notes.updatedAt)
    .all();

  const tagRows = await db.select().from(noteTags).all();
  const tagsById = new Map<number, string[]>();
  for (const r of tagRows) {
    const arr = tagsById.get(r.noteId) ?? [];
    arr.push(r.tag);
    tagsById.set(r.noteId, arr);
  }

  return rows
    .map((r) => ({
      slug: r.slug,
      title: r.title,
      tags: tagsById.get(r.id) ?? [],
      updatedAt: r.updatedAt,
    }))
    .reverse();
}

export type NoteDetail = {
  id: number;
  slug: string;
  title: string;
  body: string;
  frontmatter: Record<string, unknown>;
  tags: string[];
  backlinks: { slug: string; title: string }[];
  updatedAt: Date;
  createdAt: Date;
};

export async function getNoteBySlug(slug: string): Promise<NoteDetail | null> {
  const row = await db.select().from(notes).where(eq(notes.slug, slug)).get();
  if (!row) return null;

  const tagRows = await db
    .select({ tag: noteTags.tag })
    .from(noteTags)
    .where(eq(noteTags.noteId, row.id))
    .all();

  const incomingLinks = await db
    .select({
      sourceId: noteLinks.sourceId,
      sourceTitle: notes.title,
      sourceSlug: notes.slug,
    })
    .from(noteLinks)
    .innerJoin(notes, eq(noteLinks.sourceId, notes.id))
    .where(eq(noteLinks.targetSlug, slug))
    .all();

  const seenBacklinks = new Set<string>();
  const backlinks: { slug: string; title: string }[] = [];
  for (const l of incomingLinks) {
    if (seenBacklinks.has(l.sourceSlug)) continue;
    seenBacklinks.add(l.sourceSlug);
    backlinks.push({ slug: l.sourceSlug, title: l.sourceTitle });
  }

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    body: row.body,
    frontmatter: row.frontmatter,
    tags: tagRows.map((t) => t.tag),
    backlinks,
    updatedAt: row.updatedAt,
    createdAt: row.createdAt,
  };
}

export async function listAllSlugs(): Promise<string[]> {
  const rows = await db.select({ slug: notes.slug }).from(notes).all();
  return rows.map((r) => r.slug);
}
