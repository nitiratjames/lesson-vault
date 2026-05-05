import { NextResponse } from "next/server";
import { searchHybrid, searchCapabilities } from "@/lib/search/hybrid";
import type { SearchMode, SearchResponse } from "@/lib/search/types";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MAX_QUERY = 200;
const DEFAULT_LIMIT = 30;
const MODES: SearchMode[] = ["keyword", "semantic", "hybrid"];

export async function GET(request: Request): Promise<NextResponse<SearchResponse>> {
  const url = new URL(request.url);
  const raw = url.searchParams.get("q") ?? "";
  const limitParam = Number.parseInt(url.searchParams.get("limit") ?? "", 10);
  const limit = Number.isFinite(limitParam)
    ? Math.min(Math.max(limitParam, 1), 100)
    : DEFAULT_LIMIT;
  const modeRaw = url.searchParams.get("mode") ?? "hybrid";
  const mode: SearchMode = (MODES as string[]).includes(modeRaw)
    ? (modeRaw as SearchMode)
    : "hybrid";

  const query = raw.slice(0, MAX_QUERY).trim();
  const start = performance.now();
  const caps = searchCapabilities();

  if (!query) {
    return NextResponse.json({
      query,
      mode,
      results: [],
      capabilities: { keyword: caps.keyword, semantic: caps.semantic },
      ms: 0,
    });
  }

  const rows = await searchHybrid(query, mode, limit);
  const results = rows.map((r) => ({
    slug: r.slug,
    title: r.title,
    tags: r.tags,
    snippet: r.snippet,
    score: r.score,
    source: r.source,
  }));

  return NextResponse.json({
    query,
    mode,
    results,
    capabilities: { keyword: caps.keyword, semantic: caps.semantic },
    ms: Math.round(performance.now() - start),
  });
}
