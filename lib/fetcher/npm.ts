import type { FetchOutcome, FetchedItem } from "./types";
import { fetchWithTimeout } from "./types";

type NpmPackument = {
  name: string;
  "dist-tags"?: { latest?: string };
  versions?: Record<string, { version: string; description?: string }>;
  time?: Record<string, string>;
};

const NPM_PKG_RE = /^(?:@[\w.-]+\/)?[\w.-]+$/;

export async function fetchNpmVersions(
  identifier: string,
  prevEtag?: string | null,
  limit = 10,
): Promise<FetchOutcome> {
  if (!NPM_PKG_RE.test(identifier)) {
    return { status: "error", items: [], error: "Invalid npm identifier" };
  }
  const url = `https://registry.npmjs.org/${encodeURIComponent(identifier).replace("%40", "@")}`;
  const headers: Record<string, string> = {
    accept: "application/json",
    "user-agent": "lesson-vault-fetcher/0.1",
  };
  if (prevEtag) headers["if-none-match"] = prevEtag;

  let res: Response;
  try {
    res = await fetchWithTimeout(url, { headers });
  } catch (err) {
    return { status: "error", items: [], error: err instanceof Error ? err.message : "fetch failed" };
  }

  if (res.status === 304) return { status: "not-modified", items: [], etag: prevEtag ?? undefined };
  if (!res.ok) {
    return {
      status: "error",
      items: [],
      error: `${res.status} ${res.statusText}`,
    };
  }

  const etag = res.headers.get("etag") ?? undefined;
  const body = (await res.json()) as NpmPackument;
  const time = body.time ?? {};
  const versions = Object.keys(body.versions ?? {}).filter(
    (v) => !v.includes("-"),
  );

  const sorted = versions
    .map((v) => ({ v, t: time[v] ? new Date(time[v]) : null }))
    .filter((x): x is { v: string; t: Date } => x.t !== null && !Number.isNaN(x.t.getTime()))
    .sort((a, b) => b.t.getTime() - a.t.getTime())
    .slice(0, limit);

  const items: FetchedItem[] = sorted.map(({ v, t }) => ({
    externalId: v,
    version: v,
    title: `${body.name} ${v}`,
    body: body.versions?.[v]?.description,
    url: `https://www.npmjs.com/package/${body.name}/v/${v}`,
    publishedAt: t,
  }));

  return { status: "ok", items, etag };
}
