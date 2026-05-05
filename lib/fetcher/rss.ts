import Parser from "rss-parser";
import type { FetchOutcome, FetchedItem } from "./types";

const parser = new Parser({
  timeout: 15_000,
  headers: { "user-agent": "lesson-vault-fetcher/0.1" },
});

export async function fetchRss(identifier: string, limit = 15): Promise<FetchOutcome> {
  let parsed;
  try {
    parsed = await parser.parseURL(identifier);
  } catch (err) {
    return { status: "error", items: [], error: err instanceof Error ? err.message : "rss failed" };
  }

  const items: FetchedItem[] = (parsed.items ?? []).slice(0, limit).map((it) => {
    const ts = it.isoDate ?? it.pubDate;
    const date = ts ? new Date(ts) : undefined;
    return {
      externalId: it.guid ?? it.link ?? `${parsed.title ?? identifier}#${it.title ?? ""}`,
      title: it.title ?? "(untitled)",
      body: it.contentSnippet ?? it.content ?? it.summary,
      url: it.link,
      publishedAt: date && !Number.isNaN(date.getTime()) ? date : undefined,
    };
  });

  return { status: "ok", items };
}
