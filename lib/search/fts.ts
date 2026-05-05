import { rawDb } from "@/lib/db/client";

let initialized = false;

export function ensureFts(): void {
  if (initialized) return;
  rawDb.exec(`
    CREATE VIRTUAL TABLE IF NOT EXISTS notes_fts USING fts5(
      slug UNINDEXED,
      title,
      tags,
      body,
      tokenize='porter unicode61 remove_diacritics 2'
    );
  `);
  initialized = true;
}

ensureFts();

const upsertStmt = rawDb.prepare(`
  INSERT INTO notes_fts (slug, title, tags, body)
  VALUES (@slug, @title, @tags, @body)
`);

const deleteStmt = rawDb.prepare(`DELETE FROM notes_fts WHERE slug = ?`);

export function syncFtsRow(input: {
  slug: string;
  title: string;
  tags: string[];
  body: string;
}): void {
  ensureFts();
  deleteStmt.run(input.slug);
  upsertStmt.run({
    slug: input.slug,
    title: input.title,
    tags: input.tags.join(" "),
    body: input.body,
  });
}

export function deleteFtsRow(slug: string): void {
  ensureFts();
  deleteStmt.run(slug);
}

export type FtsResult = {
  slug: string;
  title: string;
  tags: string;
  snippet: string;
  score: number;
};

const searchStmt = rawDb.prepare(`
  SELECT
    slug,
    title,
    tags,
    snippet(notes_fts, 3, '<mark>', '</mark>', '…', 16) AS snippet,
    bm25(notes_fts, 8.0, 4.0, 1.0) AS score
  FROM notes_fts
  WHERE notes_fts MATCH ?
  ORDER BY score
  LIMIT ?
`);

function buildMatchExpression(q: string): string | null {
  const cleaned = q.trim();
  if (!cleaned) return null;
  const tokens = cleaned
    .split(/\s+/)
    .map((t) => t.replace(/["()*:^]/g, ""))
    .filter((t) => t.length > 0);
  if (tokens.length === 0) return null;
  return tokens.map((t) => `${JSON.stringify(t)}*`).join(" ");
}

export function searchFts(query: string, limit = 30): FtsResult[] {
  ensureFts();
  const expr = buildMatchExpression(query);
  if (!expr) return [];
  try {
    return searchStmt.all(expr, limit) as FtsResult[];
  } catch {
    return [];
  }
}

const countFts = rawDb.prepare(`SELECT COUNT(*) as c FROM notes_fts`);

type NoteRow = {
  slug: string;
  title: string;
  body: string;
  tags: string;
};

const rebuildSelect = rawDb.prepare(`
  SELECT
    n.slug AS slug,
    n.title AS title,
    n.body AS body,
    COALESCE(GROUP_CONCAT(nt.tag, ' '), '') AS tags
  FROM notes n
  LEFT JOIN note_tags nt ON nt.note_id = n.id
  GROUP BY n.id
`);

export function rebuildFts(): number {
  ensureFts();
  rawDb.exec(`DELETE FROM notes_fts`);
  const rows = rebuildSelect.all() as NoteRow[];
  const tx = rawDb.transaction((batch: NoteRow[]) => {
    for (const r of batch) {
      upsertStmt.run({ slug: r.slug, title: r.title, tags: r.tags ?? "", body: r.body });
    }
  });
  tx(rows);
  return rows.length;
}

export function ftsCount(): number {
  ensureFts();
  const row = countFts.get() as { c: number };
  return row.c;
}
