import type { Statement } from "better-sqlite3";
import { rawDb, vectorEnabled } from "@/lib/db/client";
import { db } from "@/lib/db/client";
import { aiRuns } from "@/lib/db/schema";
import { chunkBody, type Chunk } from "./chunk";
import { embedTexts, embeddingsAvailable, DEFAULT_EMBEDDING } from "@/lib/ai/embed";

const DIM = DEFAULT_EMBEDDING.dim;

let initialized = false;

export function ensureVec(): boolean {
  if (!vectorEnabled) return false;
  if (initialized) return true;

  rawDb.exec(`
    CREATE TABLE IF NOT EXISTS note_chunks (
      slug TEXT NOT NULL,
      chunk_idx INTEGER NOT NULL,
      text TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      PRIMARY KEY (slug, chunk_idx)
    );
    CREATE INDEX IF NOT EXISTS note_chunks_slug ON note_chunks(slug);
  `);

  rawDb.exec(`
    CREATE VIRTUAL TABLE IF NOT EXISTS notes_vec USING vec0(
      rowid INTEGER PRIMARY KEY,
      embedding FLOAT[${DIM}]
    );
  `);

  initialized = true;
  return true;
}

type Stmts = {
  insertChunk: Statement;
  deleteChunks: Statement;
  selectChunkRowids: Statement;
  insertVec: Statement;
  deleteVec: Statement;
  knn: Statement;
};

let stmts: Stmts | null = null;

function getStmts(): Stmts | null {
  if (!ensureVec()) return null;
  if (stmts) return stmts;
  stmts = {
    insertChunk: rawDb.prepare(`
      INSERT INTO note_chunks (slug, chunk_idx, text, created_at)
      VALUES (@slug, @chunk_idx, @text, @created_at)
    `),
    deleteChunks: rawDb.prepare(`DELETE FROM note_chunks WHERE slug = ?`),
    selectChunkRowids: rawDb.prepare(`SELECT rowid FROM note_chunks WHERE slug = ?`),
    insertVec: rawDb.prepare(`INSERT INTO notes_vec (rowid, embedding) VALUES (?, ?)`),
    deleteVec: rawDb.prepare(`DELETE FROM notes_vec WHERE rowid = ?`),
    knn: rawDb.prepare(`
      SELECT
        c.slug AS slug,
        c.chunk_idx AS chunkIdx,
        c.text AS text,
        v.distance AS distance
      FROM notes_vec v
      JOIN note_chunks c ON c.rowid = v.rowid
      WHERE v.embedding MATCH ? AND k = ?
      ORDER BY v.distance
    `),
  };
  return stmts;
}

function toFloat32Buffer(vec: number[]): Buffer {
  const f32 = new Float32Array(vec);
  return Buffer.from(f32.buffer, f32.byteOffset, f32.byteLength);
}

export type IndexNoteInput = {
  slug: string;
  title: string;
  body: string;
};

export type IndexResult = {
  chunks: number;
  reused: boolean;
  inputTokens: number;
  costMicroUsd: number;
  model: string;
};

export async function indexNoteVectors(input: IndexNoteInput): Promise<IndexResult> {
  const s = getStmts();
  if (!s) {
    return { chunks: 0, reused: false, inputTokens: 0, costMicroUsd: 0, model: "(disabled)" };
  }
  if (!embeddingsAvailable()) {
    return { chunks: 0, reused: false, inputTokens: 0, costMicroUsd: 0, model: "(no key)" };
  }

  const chunks = chunkBody(input.title, input.body);
  const oldRowidRows = s.selectChunkRowids.all(input.slug) as { rowid: number }[];
  const tx = rawDb.transaction(() => {
    for (const r of oldRowidRows) {
      s.deleteVec.run(r.rowid);
    }
    s.deleteChunks.run(input.slug);
  });
  tx();

  if (chunks.length === 0) {
    return { chunks: 0, reused: false, inputTokens: 0, costMicroUsd: 0, model: DEFAULT_EMBEDDING.modelId };
  }

  const embed = await embedTexts(chunks.map((c) => c.text));
  const now = Date.now();

  const writeTx = rawDb.transaction((items: { chunk: Chunk; vec: number[] }[]) => {
    for (const { chunk, vec } of items) {
      const result = s.insertChunk.run({
        slug: input.slug,
        chunk_idx: chunk.index,
        text: chunk.text,
        created_at: now,
      });
      const rowid = Number(result.lastInsertRowid);
      s.insertVec.run(rowid, toFloat32Buffer(vec));
    }
  });
  writeTx(chunks.map((chunk, i) => ({ chunk, vec: embed.vectors[i] })));

  await db
    .insert(aiRuns)
    .values({
      noteSlug: input.slug,
      type: "embed",
      provider: "openai",
      model: embed.model,
      inputHash: `embed:${input.slug}:${chunks.length}`,
      output: `${chunks.length} chunks · ${embed.dim} dim`,
      inputTokens: embed.inputTokens,
      cachedInputTokens: 0,
      outputTokens: 0,
      costMicroUsd: embed.costMicroUsd,
      cacheHit: false,
      createdAt: new Date(),
    })
    .run();

  return {
    chunks: chunks.length,
    reused: false,
    inputTokens: embed.inputTokens,
    costMicroUsd: embed.costMicroUsd,
    model: embed.model,
  };
}

export function removeNoteVectors(slug: string): void {
  const s = getStmts();
  if (!s) return;
  const oldRowidRows = s.selectChunkRowids.all(slug) as { rowid: number }[];
  const tx = rawDb.transaction(() => {
    for (const r of oldRowidRows) {
      s.deleteVec.run(r.rowid);
    }
    s.deleteChunks.run(slug);
  });
  tx();
}

export type VectorHit = {
  slug: string;
  chunkIdx: number;
  text: string;
  distance: number;
};

export async function searchVectors(query: string, k = 20): Promise<VectorHit[]> {
  const s = getStmts();
  if (!s) return [];
  if (!embeddingsAvailable()) return [];
  if (!query.trim()) return [];

  const embed = await embedTexts([query]);
  const vec = embed.vectors[0];
  if (!vec) return [];

  try {
    return s.knn.all(toFloat32Buffer(vec), k) as VectorHit[];
  } catch {
    return [];
  }
}

export function vectorIndexStats(): { chunks: number; notes: number } {
  if (!ensureVec()) return { chunks: 0, notes: 0 };
  const chunkCount = rawDb.prepare(`SELECT COUNT(*) AS c FROM note_chunks`).get() as { c: number };
  const noteCount = rawDb
    .prepare(`SELECT COUNT(DISTINCT slug) AS c FROM note_chunks`)
    .get() as { c: number };
  return { chunks: Number(chunkCount.c), notes: Number(noteCount.c) };
}
