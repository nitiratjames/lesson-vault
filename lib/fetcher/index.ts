import { eq, and, desc, sql, gt } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  notes,
  sources,
  sourceUpdates,
  type Source,
  type SourceUpdate,
} from "@/lib/db/schema";
import { fetchGithubReleases } from "./github";
import { fetchNpmVersions } from "./npm";
import { fetchRss } from "./rss";
import type { FetchOutcome, SourceKind, SourceRef } from "./types";

const STALE_AFTER_MS = 6 * 60 * 60 * 1000; // 6h dedupe window for manual re-runs

function readSourceRefs(fm: Record<string, unknown> | null): SourceRef[] {
  if (!fm || !Array.isArray(fm.sources)) return [];
  const out: SourceRef[] = [];
  for (const raw of fm.sources) {
    if (!raw || typeof raw !== "object") continue;
    const obj = raw as Record<string, unknown>;
    if (typeof obj.github === "string") out.push({ type: "github", identifier: obj.github });
    else if (typeof obj.npm === "string") out.push({ type: "npm", identifier: obj.npm });
    else if (typeof obj.pypi === "string") out.push({ type: "pypi", identifier: obj.pypi });
    else if (typeof obj.rss === "string") out.push({ type: "rss", identifier: obj.rss });
    else if (typeof obj.url === "string") out.push({ type: "url", identifier: obj.url });
  }
  return out;
}

export async function gatherSourcesFromVault(): Promise<Map<string, { ref: SourceRef; slugs: string[] }>> {
  const rows = await db
    .select({ slug: notes.slug, frontmatter: notes.frontmatter })
    .from(notes)
    .all();
  const map = new Map<string, { ref: SourceRef; slugs: string[] }>();
  for (const r of rows) {
    const refs = readSourceRefs(r.frontmatter);
    for (const ref of refs) {
      const key = `${ref.type}:${ref.identifier}`;
      const entry = map.get(key) ?? { ref, slugs: [] };
      if (!entry.slugs.includes(r.slug)) entry.slugs.push(r.slug);
      map.set(key, entry);
    }
  }
  return map;
}

async function ensureSource(ref: SourceRef): Promise<Source> {
  const existing = await db
    .select()
    .from(sources)
    .where(and(eq(sources.type, ref.type), eq(sources.identifier, ref.identifier)))
    .get();
  if (existing) return existing;
  const inserted = await db
    .insert(sources)
    .values({
      type: ref.type,
      identifier: ref.identifier,
      failureCount: 0,
    })
    .returning()
    .get();
  return inserted;
}

async function dispatch(ref: SourceRef, prevEtag: string | null): Promise<FetchOutcome> {
  if (ref.type === "github") return fetchGithubReleases(ref.identifier, prevEtag);
  if (ref.type === "npm") return fetchNpmVersions(ref.identifier, prevEtag);
  if (ref.type === "rss") return fetchRss(ref.identifier);
  return { status: "ok", items: [] };
}

export type FetchSourceResult = {
  ref: SourceRef;
  status: FetchOutcome["status"];
  newCount: number;
  totalSeen: number;
  error?: string;
};

export async function fetchSourceOnce(ref: SourceRef): Promise<FetchSourceResult> {
  const src = await ensureSource(ref);
  const outcome = await dispatch(ref, src.etag);
  const now = new Date();

  if (outcome.status === "error") {
    await db
      .update(sources)
      .set({
        lastCheckedAt: now,
        failureCount: src.failureCount + 1,
        lastError: outcome.error?.slice(0, 500) ?? "unknown",
      })
      .where(eq(sources.id, src.id))
      .run();
    return { ref, status: "error", newCount: 0, totalSeen: 0, error: outcome.error };
  }

  if (outcome.status === "not-modified") {
    await db
      .update(sources)
      .set({ lastCheckedAt: now, failureCount: 0, lastError: null })
      .where(eq(sources.id, src.id))
      .run();
    return { ref, status: "not-modified", newCount: 0, totalSeen: 0 };
  }

  // ok
  let newCount = 0;
  let mostRecent: Date | null = null;

  for (const item of outcome.items) {
    const existing = await db
      .select({ id: sourceUpdates.id })
      .from(sourceUpdates)
      .where(and(eq(sourceUpdates.sourceId, src.id), eq(sourceUpdates.externalId, item.externalId)))
      .get();
    if (existing) continue;

    await db
      .insert(sourceUpdates)
      .values({
        sourceId: src.id,
        externalId: item.externalId,
        version: item.version ?? null,
        title: item.title.slice(0, 500),
        body: item.body?.slice(0, 8000) ?? null,
        url: item.url ?? null,
        publishedAt: item.publishedAt ?? null,
        fetchedAt: now,
      })
      .run();
    newCount += 1;
    if (item.publishedAt && (!mostRecent || item.publishedAt > mostRecent)) {
      mostRecent = item.publishedAt;
    }
  }

  await db
    .update(sources)
    .set({
      lastCheckedAt: now,
      etag: outcome.etag ?? src.etag,
      lastModifiedHeader: outcome.lastModified ?? src.lastModifiedHeader,
      lastPublishedAt: mostRecent ?? src.lastPublishedAt,
      failureCount: 0,
      lastError: null,
    })
    .where(eq(sources.id, src.id))
    .run();

  return { ref, status: "ok", newCount, totalSeen: outcome.items.length };
}

export type RunResult = {
  ranAt: Date;
  sources: FetchSourceResult[];
  totalNew: number;
  totalErrors: number;
};

export async function runFetchAll(): Promise<RunResult> {
  const ranAt = new Date();
  const map = await gatherSourcesFromVault();
  const out: FetchSourceResult[] = [];
  for (const { ref } of map.values()) {
    const r = await fetchSourceOnce(ref);
    out.push(r);
  }
  return {
    ranAt,
    sources: out,
    totalNew: out.reduce((acc, r) => acc + r.newCount, 0),
    totalErrors: out.filter((r) => r.status === "error").length,
  };
}

export async function recentUpdatesForSlug(
  slug: string,
  sinceMs = STALE_AFTER_MS * 30,
): Promise<{ source: Source; updates: SourceUpdate[] }[]> {
  const note = await db.select().from(notes).where(eq(notes.slug, slug)).get();
  if (!note) return [];
  const refs = readSourceRefs(note.frontmatter);
  if (refs.length === 0) return [];

  const cutoff = new Date(Date.now() - sinceMs);
  const out: { source: Source; updates: SourceUpdate[] }[] = [];
  for (const ref of refs) {
    const src = await db
      .select()
      .from(sources)
      .where(and(eq(sources.type, ref.type), eq(sources.identifier, ref.identifier)))
      .get();
    if (!src) continue;
    const updates = await db
      .select()
      .from(sourceUpdates)
      .where(and(eq(sourceUpdates.sourceId, src.id), gt(sourceUpdates.publishedAt, cutoff)))
      .orderBy(desc(sourceUpdates.publishedAt))
      .limit(10)
      .all();
    if (updates.length > 0) out.push({ source: src, updates });
  }
  return out;
}

export type FetcherStats = {
  sources: number;
  updates: number;
  lastRunAt: Date | null;
};

export async function fetcherStats(): Promise<FetcherStats> {
  const [{ s }] = await db.select({ s: sql<number>`count(*)` }).from(sources).all();
  const [{ u }] = await db.select({ u: sql<number>`count(*)` }).from(sourceUpdates).all();
  const last = await db
    .select({ t: sources.lastCheckedAt })
    .from(sources)
    .orderBy(desc(sources.lastCheckedAt))
    .limit(1)
    .all();
  const lastRunAt = last[0]?.t ?? null;
  return { sources: Number(s ?? 0), updates: Number(u ?? 0), lastRunAt };
}

export type SourceKindStat = { type: SourceKind; count: number };
