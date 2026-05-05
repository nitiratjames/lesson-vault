function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function cdata(s: string): string {
  return `<![CDATA[${s.replace(/]]>/g, "]]]]><![CDATA[>")}]]>`;
}

export type FeedSite = {
  title: string;
  description: string;
  url: string;
  language?: string;
};

export type FeedItem = {
  title: string;
  link: string;
  description: string;
  pubDate: Date;
  guid: string;
  categories?: string[];
};

export function buildRssFeed(site: FeedSite, items: FeedItem[]): string {
  const root = site.url.replace(/\/$/, "");
  const lastBuild = items[0]?.pubDate ?? new Date();
  const xmlItems = items
    .map((item) => {
      const cats = (item.categories ?? [])
        .map((c) => `      <category>${escapeXml(c)}</category>`)
        .join("\n");
      return `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${escapeXml(`${root}${item.link}`)}</link>
      <guid isPermaLink="false">${escapeXml(item.guid)}</guid>
      <pubDate>${item.pubDate.toUTCString()}</pubDate>
      <description>${cdata(item.description)}</description>
${cats}
    </item>`;
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(site.title)}</title>
    <link>${escapeXml(root)}</link>
    <atom:link href="${escapeXml(`${root}/feed.xml`)}" rel="self" type="application/rss+xml" />
    <description>${escapeXml(site.description)}</description>
    <language>${escapeXml(site.language ?? "en")}</language>
    <lastBuildDate>${lastBuild.toUTCString()}</lastBuildDate>
${xmlItems}
  </channel>
</rss>
`;
}
