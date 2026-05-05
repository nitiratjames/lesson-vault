export type SourceKind = "github" | "npm" | "pypi" | "rss" | "url";

export type SourceRef = {
  type: SourceKind;
  identifier: string;
};

export type FetchedItem = {
  externalId: string;
  version?: string;
  title: string;
  body?: string;
  url?: string;
  publishedAt?: Date;
};

export type FetchOutcome = {
  status: "ok" | "not-modified" | "error";
  items: FetchedItem[];
  etag?: string;
  lastModified?: string;
  error?: string;
};

const FETCH_TIMEOUT_MS = 15_000;

export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
): Promise<Response> {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: ctl.signal });
  } finally {
    clearTimeout(t);
  }
}
