import { db } from "@/lib/db/client";
import { notes, noteTags } from "@/lib/db/schema";

export type DbRow = {
  slug: string;
  title: string;
  tags: string[];
  isPublic: boolean;
  isReview: boolean;
  sources: string[];
  updatedAt: Date;
};

export type DbFilters = {
  tag?: string;
  publicOnly?: boolean;
  reviewOnly?: boolean;
  sort?: "title" | "updated";
  dir?: "asc" | "desc";
};

function describeSource(s: unknown): string | null {
  if (!s || typeof s !== "object") return null;
  const obj = s as Record<string, unknown>;
  if (typeof obj.github === "string") return `gh:${obj.github}`;
  if (typeof obj.npm === "string") return `npm:${obj.npm}`;
  if (typeof obj.pypi === "string") return `pypi:${obj.pypi}`;
  if (typeof obj.rss === "string") return `rss:${obj.rss}`;
  if (typeof obj.url === "string") return obj.url;
  return null;
}

export async function listDatabase(filters: DbFilters = {}): Promise<DbRow[]> {
  const noteRows = await db.select().from(notes).all();
  const tagRows = await db.select().from(noteTags).all();

  const tagsById = new Map<number, string[]>();
  for (const r of tagRows) {
    const arr = tagsById.get(r.noteId) ?? [];
    arr.push(r.tag);
    tagsById.set(r.noteId, arr);
  }

  const rows: DbRow[] = noteRows.map((n) => {
    const fm = (n.frontmatter ?? {}) as Record<string, unknown>;
    const sources = Array.isArray(fm.sources) ? fm.sources : [];
    return {
      slug: n.slug,
      title: n.title,
      tags: tagsById.get(n.id) ?? [],
      isPublic: Boolean(fm.public),
      isReview: Boolean(fm.review),
      sources: sources.map(describeSource).filter((s): s is string => s !== null),
      updatedAt: n.updatedAt,
    };
  });

  let filtered = rows;
  if (filters.tag) {
    filtered = filtered.filter((r) => r.tags.includes(filters.tag!));
  }
  if (filters.publicOnly) {
    filtered = filtered.filter((r) => r.isPublic);
  }
  if (filters.reviewOnly) {
    filtered = filtered.filter((r) => r.isReview);
  }

  const sort = filters.sort ?? "updated";
  const dir = filters.dir ?? "desc";
  filtered.sort((a, b) => {
    const sign = dir === "desc" ? -1 : 1;
    if (sort === "title") return a.title.localeCompare(b.title) * sign;
    return (a.updatedAt.getTime() - b.updatedAt.getTime()) * sign;
  });

  return filtered;
}
