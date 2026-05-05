import type { FetchOutcome, FetchedItem } from "./types";
import { fetchWithTimeout } from "./types";

type GhRelease = {
  id: number;
  name: string | null;
  tag_name: string;
  body: string | null;
  html_url: string;
  published_at: string | null;
  draft: boolean;
  prerelease: boolean;
};

const GITHUB_REPO_RE = /^[\w.-]+\/[\w.-]+$/;

export async function fetchGithubReleases(
  identifier: string,
  prevEtag?: string | null,
  perPage = 10,
): Promise<FetchOutcome> {
  if (!GITHUB_REPO_RE.test(identifier)) {
    return { status: "error", items: [], error: "Invalid github identifier" };
  }
  const url = `https://api.github.com/repos/${identifier}/releases?per_page=${perPage}`;
  const headers: Record<string, string> = {
    accept: "application/vnd.github+json",
    "user-agent": "lesson-vault-fetcher/0.1",
    "x-github-api-version": "2022-11-28",
  };
  if (prevEtag) headers["if-none-match"] = prevEtag;
  if (process.env.GITHUB_TOKEN) {
    headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  let res: Response;
  try {
    res = await fetchWithTimeout(url, { headers });
  } catch (err) {
    return { status: "error", items: [], error: err instanceof Error ? err.message : "fetch failed" };
  }

  if (res.status === 304) {
    return { status: "not-modified", items: [], etag: prevEtag ?? undefined };
  }
  if (!res.ok) {
    return {
      status: "error",
      items: [],
      error: `${res.status} ${res.statusText}`,
    };
  }

  const etag = res.headers.get("etag") ?? undefined;
  const body = (await res.json()) as GhRelease[];
  const items: FetchedItem[] = body
    .filter((r) => !r.draft && !r.prerelease)
    .map((r) => ({
      externalId: String(r.id),
      version: r.tag_name,
      title: r.name?.trim() || r.tag_name,
      body: r.body ?? undefined,
      url: r.html_url,
      publishedAt: r.published_at ? new Date(r.published_at) : undefined,
    }));

  return { status: "ok", items, etag };
}
