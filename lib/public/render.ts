import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeShiki from "@shikijs/rehype";
import { remarkWikilink } from "@/lib/markdown/remark-wikilink";
import { remarkCallout } from "@/lib/markdown/remark-callout";
import { rehypeMermaid } from "@/lib/markdown/rehype-mermaid";

export type PublicResolveResult = {
  resolvedSlug: string | null;
  isPublic: boolean;
};

function buildResolver(publicSlugs: Set<string>) {
  return (target: string): string | null => {
    if (publicSlugs.has(target)) return `${target}/`;
    const lower = target.toLowerCase();
    for (const slug of publicSlugs) {
      if (slug.toLowerCase() === lower) return `${slug}/`;
      if (slug.toLowerCase().endsWith(`/${lower}`)) return `${slug}/`;
    }
    return null;
  };
}

export async function renderPublicMarkdown(body: string, publicSlugs: Set<string>): Promise<string> {
  const resolve = buildResolver(publicSlugs);
  const file = await unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkCallout)
    .use(remarkWikilink, { resolve })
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
