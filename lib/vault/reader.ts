import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import matter from "gray-matter";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { notes, noteTags, noteLinks } from "@/lib/db/schema";
import { VAULT_DIR, pathToSlug, isMarkdown } from "./paths";
import { parseFrontmatter, type Frontmatter } from "./frontmatter";
import { extractWikilinks } from "@/lib/markdown/wikilinks";
import { syncFtsRow, deleteFtsRow } from "@/lib/search/fts";
import { indexNoteVectors, removeNoteVectors } from "@/lib/search/vector";
import { embeddingsAvailable } from "@/lib/ai/embed";

export type ParsedNote = {
  path: string;
  slug: string;
  title: string;
  frontmatter: Frontmatter;
  body: string;
  hash: string;
  links: { targetSlug: string; type: "wikilink" | "embed" }[];
};

function hashContent(content: string): string {
  return crypto.createHash("sha256").update(content).digest("hex").slice(0, 16);
}

function deriveTitle(slug: string, frontmatter: Frontmatter, body: string): string {
  if (frontmatter.title) return frontmatter.title;
  const headingMatch = body.match(/^#\s+(.+)$/m);
  if (headingMatch) return headingMatch[1].trim();
  return path.basename(slug);
}

export async function parseNoteFile(absPath: string): Promise<ParsedNote> {
  const raw = await fs.readFile(absPath, "utf8");
  const { data, content } = matter(raw);
  const frontmatter = parseFrontmatter(data);
  const slug = pathToSlug(absPath);
  const title = deriveTitle(slug, frontmatter, content);
  const links = extractWikilinks(content);

  return {
    path: path.relative(VAULT_DIR, absPath).replace(/\\/g, "/"),
    slug,
    title,
    frontmatter,
    body: content,
    hash: hashContent(raw),
    links,
  };
}

async function* walkVault(dir: string): AsyncGenerator<string> {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "_attachments" || entry.name === "node_modules") continue;
      yield* walkVault(full);
    } else if (isMarkdown(full)) {
      yield full;
    }
  }
}

export async function upsertNote(parsed: ParsedNote): Promise<number> {
  const now = new Date();
  const existing = await db.select().from(notes).where(eq(notes.slug, parsed.slug)).get();

  if (existing) {
    if (existing.hash === parsed.hash) return existing.id;
    await db
      .update(notes)
      .set({
        path: parsed.path,
        title: parsed.title,
        frontmatter: parsed.frontmatter,
        body: parsed.body,
        hash: parsed.hash,
        updatedAt: now,
      })
      .where(eq(notes.id, existing.id))
      .run();

    await db.delete(noteTags).where(eq(noteTags.noteId, existing.id)).run();
    await db.delete(noteLinks).where(eq(noteLinks.sourceId, existing.id)).run();
    await insertRelations(existing.id, parsed);
    syncFtsRow({
      slug: parsed.slug,
      title: parsed.title,
      tags: parsed.frontmatter.tags,
      body: parsed.body,
    });
    if (embeddingsAvailable()) {
      await indexNoteVectors({
        slug: parsed.slug,
        title: parsed.title,
        body: parsed.body,
      }).catch((err) => console.warn(`[embed] ${parsed.slug}:`, err));
    }
    return existing.id;
  }

  const inserted = await db
    .insert(notes)
    .values({
      path: parsed.path,
      slug: parsed.slug,
      title: parsed.title,
      frontmatter: parsed.frontmatter,
      body: parsed.body,
      hash: parsed.hash,
      createdAt: now,
      updatedAt: now,
    })
    .returning({ id: notes.id })
    .get();

  await insertRelations(inserted.id, parsed);
  syncFtsRow({
    slug: parsed.slug,
    title: parsed.title,
    tags: parsed.frontmatter.tags,
    body: parsed.body,
  });
  if (embeddingsAvailable()) {
    await indexNoteVectors({
      slug: parsed.slug,
      title: parsed.title,
      body: parsed.body,
    }).catch((err) => console.warn(`[embed] ${parsed.slug}:`, err));
  }
  return inserted.id;
}

async function insertRelations(noteId: number, parsed: ParsedNote) {
  if (parsed.frontmatter.tags.length > 0) {
    await db
      .insert(noteTags)
      .values(parsed.frontmatter.tags.map((tag) => ({ noteId, tag })))
      .onConflictDoNothing()
      .run();
  }
  if (parsed.links.length > 0) {
    await db
      .insert(noteLinks)
      .values(parsed.links.map((l) => ({ sourceId: noteId, ...l })))
      .onConflictDoNothing()
      .run();
  }
}

export async function deleteNoteByPath(absPath: string) {
  const slug = pathToSlug(absPath);
  await db.delete(notes).where(eq(notes.slug, slug)).run();
  deleteFtsRow(slug);
  removeNoteVectors(slug);
}

export async function reindexAll(): Promise<{ count: number; ms: number }> {
  const start = Date.now();
  let count = 0;
  for await (const file of walkVault(VAULT_DIR)) {
    const parsed = await parseNoteFile(file);
    await upsertNote(parsed);
    count++;
  }
  return { count, ms: Date.now() - start };
}

export async function reindexOne(absPath: string): Promise<number> {
  const parsed = await parseNoteFile(absPath);
  return upsertNote(parsed);
}
