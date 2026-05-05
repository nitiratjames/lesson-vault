import { db } from "@/lib/db/client";
import { notes, noteTags, noteLinks } from "@/lib/db/schema";

export type GraphNode = {
  id: string;
  label: string;
  tags: string[];
  weight: number;
};

export type GraphEdge = {
  source: string;
  target: string;
};

export type GraphData = {
  nodes: GraphNode[];
  edges: GraphEdge[];
};

export async function loadGraph(): Promise<GraphData> {
  const noteRows = await db.select({ slug: notes.slug, title: notes.title }).from(notes).all();
  const tagRows = await db.select().from(noteTags).all();
  const linkRows = await db.select().from(noteLinks).all();

  const validSlugs = new Set(noteRows.map((n) => n.slug));

  const tagsBySlug = new Map<string, string[]>();
  const noteIdToSlug = new Map<number, string>();

  const slugRows = await db.select({ id: notes.id, slug: notes.slug }).from(notes).all();
  for (const r of slugRows) noteIdToSlug.set(r.id, r.slug);

  for (const t of tagRows) {
    const slug = noteIdToSlug.get(t.noteId);
    if (!slug) continue;
    const arr = tagsBySlug.get(slug) ?? [];
    arr.push(t.tag);
    tagsBySlug.set(slug, arr);
  }

  const incoming = new Map<string, number>();
  const edges: GraphEdge[] = [];
  for (const l of linkRows) {
    const sourceSlug = noteIdToSlug.get(l.sourceId);
    if (!sourceSlug) continue;
    if (!validSlugs.has(l.targetSlug)) continue;
    if (sourceSlug === l.targetSlug) continue;
    edges.push({ source: sourceSlug, target: l.targetSlug });
    incoming.set(l.targetSlug, (incoming.get(l.targetSlug) ?? 0) + 1);
  }

  const nodes: GraphNode[] = noteRows.map((n) => ({
    id: n.slug,
    label: n.title,
    tags: tagsBySlug.get(n.slug) ?? [],
    weight: incoming.get(n.slug) ?? 0,
  }));

  return { nodes, edges };
}
