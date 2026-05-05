import fs from "node:fs/promises";
import fsSync from "node:fs";
import path from "node:path";
import { db } from "@/lib/db/client";
import { notes, noteTags } from "@/lib/db/schema";
import { renderPublicMarkdown } from "@/lib/public/render";
import { SITE_CSS } from "@/lib/public/site-css";
import {
  pageHtml,
  indexBody,
  noteBody,
  type SiteConfig,
  type IndexEntry,
} from "@/lib/public/template";
import { buildSitemap } from "@/lib/public/sitemap";
import { buildRssFeed } from "@/lib/public/feed";

const OUT_DIR = path.join(process.cwd(), "out-public");

const SITE: SiteConfig = {
  title: process.env.PUBLIC_SITE_TITLE ?? "Lesson Vault",
  description:
    process.env.PUBLIC_SITE_DESCRIPTION ??
    "A living knowledge base for dev, AI, and ML lessons.",
  url: process.env.PUBLIC_SITE_URL ?? "http://localhost:3001",
};

// Cloudflare Pages _headers — set CSP, HSTS, frame, etc.
const HEADERS = `/*
  Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
  X-Content-Type-Options: nosniff
  X-Frame-Options: DENY
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
  Content-Security-Policy: default-src 'self'; script-src 'none'; style-src 'self'; img-src 'self' data: https:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'

/site.css
  Cache-Control: public, max-age=31536000, immutable

/feed.xml
  Content-Type: application/rss+xml; charset=utf-8
  Cache-Control: public, max-age=900

/sitemap.xml
  Content-Type: application/xml; charset=utf-8
  Cache-Control: public, max-age=3600
`;

const ROBOTS = (siteUrl: string) =>
  `User-agent: *
Allow: /
Sitemap: ${siteUrl.replace(/\/$/, "")}/sitemap.xml
`;

async function ensureDir(p: string) {
  await fs.mkdir(p, { recursive: true });
}

async function clearDir(dir: string) {
  if (!fsSync.existsSync(dir)) return;
  await fs.rm(dir, { recursive: true, force: true });
}

const SECRET_PATTERNS: RegExp[] = [
  /sk-[A-Za-z0-9]{20,}/,
  /AKIA[0-9A-Z]{16}/,
  /-----BEGIN [A-Z ]+ PRIVATE KEY-----/,
  /xox[baprs]-[A-Za-z0-9-]{10,}/,
  /ghp_[A-Za-z0-9]{36}/,
  /AIza[0-9A-Za-z\-_]{35}/,
];

function checkSecrets(slug: string, body: string) {
  for (const re of SECRET_PATTERNS) {
    if (re.test(body)) {
      throw new Error(`[build-public] secret-like pattern in ${slug}: ${re.source}`);
    }
  }
}

async function main() {
  const all = await db.select().from(notes).all();
  const publicNotes = all.filter((n) => Boolean((n.frontmatter as Record<string, unknown>).public));

  console.log(`[build-public] ${publicNotes.length} of ${all.length} notes are public`);

  await clearDir(OUT_DIR);
  await ensureDir(OUT_DIR);

  // CSS
  await fs.writeFile(path.join(OUT_DIR, "site.css"), SITE_CSS, "utf8");

  // Headers + robots
  await fs.writeFile(path.join(OUT_DIR, "_headers"), HEADERS, "utf8");
  await fs.writeFile(path.join(OUT_DIR, "robots.txt"), ROBOTS(SITE.url), "utf8");

  const tagRows = await db.select().from(noteTags).all();
  const tagsBySlug = new Map<string, string[]>();
  for (const r of tagRows) {
    const note = all.find((n) => n.id === r.noteId);
    if (!note) continue;
    const arr = tagsBySlug.get(note.slug) ?? [];
    arr.push(r.tag);
    tagsBySlug.set(note.slug, arr);
  }

  const publicSlugs = new Set(publicNotes.map((n) => n.slug));
  const indexEntries: IndexEntry[] = [];

  for (const note of publicNotes) {
    checkSecrets(note.slug, note.body);
    const tags = tagsBySlug.get(note.slug) ?? [];
    const fm = note.frontmatter as Record<string, unknown>;
    const summary = typeof fm.summary === "string" ? fm.summary : null;

    const html = await renderPublicMarkdown(note.body, publicSlugs);
    const body = noteBody({
      title: note.title,
      tags,
      summary,
      updatedAt: note.updatedAt,
      contentHtml: html,
    });

    const page = pageHtml(
      {
        title: note.title,
        description: summary ?? SITE.description,
        path: `/${note.slug}/`,
        tags,
        updatedAt: note.updatedAt,
      },
      SITE,
      body,
    );

    const noteDir = path.join(OUT_DIR, note.slug);
    await ensureDir(noteDir);
    await fs.writeFile(path.join(noteDir, "index.html"), page, "utf8");

    indexEntries.push({
      slug: note.slug,
      title: note.title,
      tags,
      updatedAt: note.updatedAt,
      summary: summary ?? undefined,
    });
  }

  indexEntries.sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());

  // Index
  const indexPage = pageHtml(
    {
      title: SITE.title,
      description: SITE.description,
      path: "/",
    },
    SITE,
    indexBody(indexEntries),
  );
  await fs.writeFile(path.join(OUT_DIR, "index.html"), indexPage, "utf8");

  // Sitemap
  const sitemap = buildSitemap(SITE.url, [
    { loc: "/", lastmod: indexEntries[0]?.updatedAt, changefreq: "weekly", priority: 1 },
    ...indexEntries.map((e) => ({
      loc: `/${e.slug}/`,
      lastmod: e.updatedAt,
      changefreq: "monthly" as const,
      priority: 0.8,
    })),
  ]);
  await fs.writeFile(path.join(OUT_DIR, "sitemap.xml"), sitemap, "utf8");

  // RSS
  const feed = buildRssFeed(
    { title: SITE.title, description: SITE.description, url: SITE.url },
    indexEntries.slice(0, 30).map((e) => ({
      title: e.title,
      link: `/${e.slug}/`,
      description: e.summary ?? "",
      pubDate: e.updatedAt,
      guid: `${SITE.url}/${e.slug}`,
      categories: e.tags,
    })),
  );
  await fs.writeFile(path.join(OUT_DIR, "feed.xml"), feed, "utf8");

  console.log(`[build-public] wrote ${indexEntries.length + 1} HTML pages to ${OUT_DIR}`);
  console.log(`[build-public] sitemap.xml + feed.xml + _headers + robots.txt + site.css`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
