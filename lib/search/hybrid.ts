import { searchFts, type FtsResult } from "./fts";
import { searchVectors, type VectorHit } from "./vector";
import { embeddingsAvailable } from "@/lib/ai/embed";
import { vectorIndexStats } from "./vector";

export type SearchMode = "keyword" | "semantic" | "hybrid";

export type HybridResult = {
  slug: string;
  title: string;
  tags: string[];
  snippet: string;
  score: number;
  source: "keyword" | "semantic" | "both";
};

const RRF_K = 60;

function rrf(rank: number): number {
  return 1 / (RRF_K + rank);
}

type FtsByRank = Map<string, { rank: number; row: FtsResult }>;
type VecByRank = Map<string, { rank: number; row: VectorHit }>;

function tagsFromFtsRow(row: FtsResult): string[] {
  return row.tags ? row.tags.split(/\s+/).filter(Boolean) : [];
}

function snippetFromVecHit(hit: VectorHit): string {
  const text = hit.text.replace(/^# .+\n+/, "").trim();
  if (text.length <= 200) return text;
  return text.slice(0, 200) + "…";
}

function joinFts(results: FtsResult[]): FtsByRank {
  const m = new Map<string, { rank: number; row: FtsResult }>();
  results.forEach((row, i) => {
    if (!m.has(row.slug)) m.set(row.slug, { rank: i, row });
  });
  return m;
}

function joinVec(results: VectorHit[]): VecByRank {
  const m = new Map<string, { rank: number; row: VectorHit }>();
  results.forEach((row, i) => {
    if (!m.has(row.slug)) m.set(row.slug, { rank: i, row });
  });
  return m;
}

export async function searchHybrid(
  query: string,
  mode: SearchMode = "hybrid",
  limit = 30,
): Promise<HybridResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const useKeyword = mode === "keyword" || mode === "hybrid";
  const useSemantic = (mode === "semantic" || mode === "hybrid") && embeddingsAvailable();

  const ftsP = useKeyword ? Promise.resolve(searchFts(trimmed, limit)) : Promise.resolve([]);
  const vecP = useSemantic ? searchVectors(trimmed, limit) : Promise.resolve([]);
  const [ftsRows, vecRows] = await Promise.all([ftsP, vecP]);

  const ftsBy = joinFts(ftsRows);
  const vecBy = joinVec(vecRows);

  const slugs = new Set<string>([...ftsBy.keys(), ...vecBy.keys()]);
  const out: HybridResult[] = [];

  for (const slug of slugs) {
    const fts = ftsBy.get(slug);
    const vec = vecBy.get(slug);
    let score = 0;
    if (fts) score += rrf(fts.rank);
    if (vec) score += rrf(vec.rank);

    const source: HybridResult["source"] = fts && vec ? "both" : fts ? "keyword" : "semantic";
    const title = fts?.row.title ?? vec?.row.slug ?? slug;
    const snippet = fts?.row.snippet ?? (vec ? snippetFromVecHit(vec.row) : "");
    const tags = fts ? tagsFromFtsRow(fts.row) : [];

    out.push({ slug, title, tags, snippet, score, source });
  }

  out.sort((a, b) => b.score - a.score);
  return out.slice(0, limit);
}

export function searchCapabilities(): {
  keyword: boolean;
  semantic: boolean;
  vectorChunks: number;
} {
  const stats = vectorIndexStats();
  return {
    keyword: true,
    semantic: embeddingsAvailable() && stats.chunks > 0,
    vectorChunks: stats.chunks,
  };
}
