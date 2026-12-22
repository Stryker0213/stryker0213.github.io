import { esc } from "./html.mjs";

/** pages: [{ url, lastmod?, alternates: [{lang, url}] }] — solo páginas indexables. */
export function sitemap(site, pages) {
  const rows = pages.map(p => `  <url>
    <loc>${esc(site.url + p.url)}</loc>${p.lastmod ? `\n    <lastmod>${p.lastmod}</lastmod>` : ""}${p.alternates.length > 1 ? p.alternates.map(a => `\n    <xhtml:link rel="alternate" hreflang="${a.lang}" href="${esc(site.url + a.url)}"/>`).join("") : ""}
  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${rows.join("\n")}
</urlset>
`;
}

export function rss(site, { lang, title, description, home, self, items }) {
  const rows = items.map(i => `  <item>
    <title>${esc(i.title)}</title>
    <link>${esc(site.url + i.url)}</link>
    <guid isPermaLink="true">${esc(site.url + i.url)}</guid>
    <pubDate>${new Date(i.date + "T00:00:00Z").toUTCString()}</pubDate>
    <description>${esc(i.summary)}</description>${(i.tags ?? []).map(x => `\n    <category>${esc(x)}</category>`).join("")}
  </item>`);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${esc(title)}</title>
  <link>${esc(site.url + home)}</link>
  <description>${esc(description)}</description>
  <language>${lang}</language>
  <atom:link href="${esc(site.url + self)}" rel="self" type="application/rss+xml"/>
${rows.join("\n")}
</channel>
</rss>
`;
}
