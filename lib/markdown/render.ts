import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeShiki from "@shikijs/rehype";
import { db } from "@/lib/db/client";
import { notes } from "@/lib/db/schema";
import { remarkWikilink } from "./remark-wikilink";
import { remarkCallout } from "./remark-callout";
import { rehypeMermaid } from "./rehype-mermaid";
import { resolveWikilink } from "./wikilinks";

let cachedSlugs: { value: Set<string>; loadedAt: number } | null = null;
const SLUG_CACHE_MS = 2_000;

async function loadSlugs(): Promise<Set<string>> {
  if (cachedSlugs && Date.now() - cachedSlugs.loadedAt < SLUG_CACHE_MS) {
    return cachedSlugs.value;
  }
  const rows = await db.select({ slug: notes.slug }).from(notes).all();
  const set = new Set(rows.map((r) => r.slug));
  cachedSlugs = { value: set, loadedAt: Date.now() };
  return set;
}

export function invalidateSlugCache() {
  cachedSlugs = null;
}

export async function renderMarkdown(body: string): Promise<string> {
  const slugs = await loadSlugs();
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkCallout)
    .use(remarkWikilink, { resolve: (target) => resolveWikilink(target, slugs) })
    .use(remarkRehype, { allowDangerousHtml: false })
    .use(rehypeMermaid)
    .use(rehypeSlug)
    .use(rehypeAutolinkHeadings, {
      behavior: "wrap",
      properties: { className: ["heading-anchor"] },
    })
    .use(rehypeShiki, {
      themes: { light: "github-light", dark: "github-dark" },
      defaultColor: false,
    })
    .use(rehypeStringify)
    .process(body);
  return String(file);
}
