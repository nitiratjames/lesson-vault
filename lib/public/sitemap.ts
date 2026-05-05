function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export type SitemapEntry = {
  loc: string;
  lastmod?: Date;
  changefreq?: "daily" | "weekly" | "monthly";
  priority?: number;
};

export function buildSitemap(baseUrl: string, entries: SitemapEntry[]): string {
  const root = baseUrl.replace(/\/$/, "");
  const urls = entries
    .map((e) => {
      const loc = `${root}${e.loc}`;
      const lastmod = e.lastmod ? `\n    <lastmod>${e.lastmod.toISOString()}</lastmod>` : "";
      const changefreq = e.changefreq ? `\n    <changefreq>${e.changefreq}</changefreq>` : "";
      const priority = e.priority !== undefined ? `\n    <priority>${e.priority.toFixed(1)}</priority>` : "";
      return `  <url>
    <loc>${escapeXml(loc)}</loc>${lastmod}${changefreq}${priority}
  </url>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`;
}
