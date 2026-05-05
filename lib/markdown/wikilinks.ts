const WIKILINK_RE = /(!?)\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]/g;

export function extractWikilinks(
  body: string,
): { targetSlug: string; type: "wikilink" | "embed" }[] {
  const seen = new Set<string>();
  const out: { targetSlug: string; type: "wikilink" | "embed" }[] = [];
  for (const match of body.matchAll(WIKILINK_RE)) {
    const isEmbed = match[1] === "!";
    const target = match[2].trim();
    const key = `${isEmbed ? "embed" : "wikilink"}:${target}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ targetSlug: target, type: isEmbed ? "embed" : "wikilink" });
  }
  return out;
}

export function resolveWikilink(target: string, allSlugs: Set<string>): string | null {
  if (allSlugs.has(target)) return target;
  const lower = target.toLowerCase();
  for (const slug of allSlugs) {
    if (slug.toLowerCase() === lower) return slug;
    if (slug.toLowerCase().endsWith(`/${lower}`)) return slug;
  }
  return null;
}
