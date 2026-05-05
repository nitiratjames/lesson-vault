function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function escape(s: string): string {
  return escapeHtml(s);
}

export type SiteConfig = {
  title: string;
  description: string;
  url: string;
  author?: string;
};

export type PageMeta = {
  title: string;
  description?: string;
  path: string;
  tags?: string[];
  publishedAt?: Date;
  updatedAt?: Date;
  ogTitle?: string;
};

const NAV = [{ href: "/", label: "Index" }];

function head(meta: PageMeta, site: SiteConfig): string {
  const fullTitle = meta.title === site.title ? meta.title : `${meta.title} — ${site.title}`;
  const description = meta.description ?? site.description;
  const canonical = `${site.url.replace(/\/$/, "")}${meta.path}`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(fullTitle)}</title>
<meta name="description" content="${escapeHtml(description)}" />
<link rel="canonical" href="${escapeHtml(canonical)}" />
<meta property="og:type" content="article" />
<meta property="og:title" content="${escapeHtml(meta.ogTitle ?? meta.title)}" />
<meta property="og:description" content="${escapeHtml(description)}" />
<meta property="og:url" content="${escapeHtml(canonical)}" />
<meta property="og:site_name" content="${escapeHtml(site.title)}" />
<meta name="twitter:card" content="summary" />
<meta name="twitter:title" content="${escapeHtml(meta.title)}" />
<meta name="twitter:description" content="${escapeHtml(description)}" />
<link rel="alternate" type="application/rss+xml" title="${escapeHtml(site.title)}" href="/feed.xml" />
<link rel="stylesheet" href="/site.css" />
</head>`;
}

function chrome(site: SiteConfig, body: string): string {
  const navHtml = NAV.map(
    (i) => `<a href="${escapeHtml(i.href)}">${escapeHtml(i.label)}</a>`,
  ).join("");
  return `<body>
<header class="site"><div class="shell row">
<a class="brand" href="/"><span class="name">${escapeHtml(site.title)}</span><span class="tag">a living index</span></a>
<nav>${navHtml}</nav>
</div></header>
<main class="shell">${body}</main>
<footer class="site"><div class="shell">local-first · obsidian-compatible · static export</div></footer>
</body></html>`;
}

export function pageHtml(meta: PageMeta, site: SiteConfig, bodyHtml: string): string {
  return head(meta, site) + chrome(site, bodyHtml);
}

export type IndexEntry = {
  slug: string;
  title: string;
  tags: string[];
  updatedAt: Date;
  summary?: string;
};

function formatDate(d: Date): string {
  return d.toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
}

export function indexBody(entries: IndexEntry[]): string {
  if (entries.length === 0) {
    return `<section><p class="eyebrow">empty for now</p><h1 class="title-1">No public notes yet.</h1></section>`;
  }
  const items = entries
    .map(
      (e) => `<li>
<a href="/${escapeHtml(e.slug)}/">
  <div>
    <div class="note-title">${escapeHtml(e.title)}</div>
    ${e.tags.length > 0 ? `<div class="note-meta">${e.tags.map((t) => `<span>#${escapeHtml(t)}</span>`).join("")}</div>` : ""}
  </div>
  <time class="note-date" datetime="${e.updatedAt.toISOString()}">${formatDate(e.updatedAt)}</time>
</a>
</li>`,
    )
    .join("");

  return `<section>
<p class="eyebrow">${entries.length} public note${entries.length === 1 ? "" : "s"}</p>
<h1 class="title-1">What I've learned, written down.</h1>
<ul class="note-list">${items}</ul>
</section>`;
}

export function noteBody(opts: {
  title: string;
  tags: string[];
  summary: string | null;
  updatedAt: Date;
  contentHtml: string;
}): string {
  const tagsHtml =
    opts.tags.length > 0
      ? `<div class="note-meta">${opts.tags.map((t) => `<span>#${escapeHtml(t)}</span>`).join("")}</div>`
      : "";
  const summaryHtml = opts.summary
    ? `<p class="note-summary">${escapeHtml(opts.summary)}</p>`
    : "";

  return `<article>
<header class="note-header">
<p class="eyebrow"><time datetime="${opts.updatedAt.toISOString()}">${formatDate(opts.updatedAt)}</time></p>
<h1 class="title-1">${escapeHtml(opts.title)}</h1>
${tagsHtml}
${summaryHtml}
</header>
<div class="prose">${opts.contentHtml}</div>
</article>`;
}
