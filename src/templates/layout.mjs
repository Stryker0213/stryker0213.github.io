import { html, jsonScript, raw } from "../lib/html.mjs";
import { DEFAULT_LANG, LANGS, OG_LOCALE, SECTIONS, t } from "../lib/i18n.mjs";

export const prefix = lang => (lang === DEFAULT_LANG ? "" : `/${lang}`);
export const sectionUrl = (type, lang) => `${prefix(lang)}/${type}/`;
export const entryUrl = e => e.type === "certifications" ? `${sectionUrl(e.type, e.lang)}#${e.slug}` : e.type === "pages" ? `${prefix(e.lang)}/${e.slug}/` : `${sectionUrl(e.type, e.lang)}${e.slug}/`;

const ICON = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'><rect width='32' height='32' rx='7' fill='%231c1917'/><text x='16' y='22' font-family='monospace' font-size='15' font-weight='700' fill='%2314b8a6' text-anchor='middle'>GV</text></svg>";

/** GitHub Pages no permite definir cabeceras: la CSP viaja en <meta>. Mermaid necesita estilos en línea; el resto del sitio no. */
const csp = mermaid => ["default-src 'none'", "script-src 'self'", `style-src 'self'${mermaid ? " 'unsafe-inline'" : ""}`, "img-src 'self' data:", "font-src 'self'",
  "connect-src 'self' https://api.github.com", "frame-src 'self'", "base-uri 'none'", "form-action 'none'"].join("; ");

export function layout(page, ctx) {
  const { site, version, nav, preview } = ctx, { lang } = page, ui = t(lang), p = prefix(lang);
  const abs = u => site.url + u;
  const other = LANGS.find(l => l !== lang);
  const switchUrl = page.alternates?.find(a => a.lang === other)?.url ?? page.fallback ?? `${prefix(other)}/`;
  const at = (href, exact) => (exact ? page.url === href : page.url.startsWith(href)) ? html` class="active" aria-current="${page.url === href ? "page" : "true"}"` : "";
  const link = (href, text, exact) => html`<li><a href="${href}"${at(href, exact)}>${text}</a></li>`;
  const noindex = page.noindex || preview;

  return html`<!DOCTYPE html>
<html lang="${lang}">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="${raw(csp(page.mermaid))}">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <title>${page.title}</title>
  <meta name="description" content="${page.description}">
  ${noindex ? html`<meta name="robots" content="noindex">` : html`<link rel="canonical" href="${abs(page.url)}">`}
  ${!noindex && page.alternates?.length > 1 ? page.alternates.map(a => html`<link rel="alternate" hreflang="${a.lang}" href="${abs(a.url)}">
  `) : ""}
  <meta property="og:site_name" content="${site.shortName}">
  <meta property="og:type" content="${page.ogType ?? "website"}">
  <meta property="og:title" content="${page.ogTitle ?? page.title}">
  <meta property="og:description" content="${page.description}">
  <meta property="og:url" content="${abs(page.url)}">
  <meta property="og:locale" content="${OG_LOCALE[lang]}">
  <meta property="og:image" content="${abs(page.og ?? ctx.defaultOg[lang])}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${page.ogTitle ?? page.title}">
  ${page.date ? html`<meta property="article:published_time" content="${page.date}">` : ""}
  ${page.updated ? html`<meta property="article:modified_time" content="${page.updated}">` : ""}
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="${raw(ICON)}">
  ${ctx.feeds[lang] ? html`<link rel="alternate" type="application/rss+xml" title="${ui.feedTitle}" href="${ctx.feeds[lang]}">` : ""}
  <link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/css/style.css?v=${version}">
  ${(page.jsonld ?? []).map(d => html`<script type="application/ld+json">${jsonScript({ "@context": "https://schema.org", ...d })}</script>
  `)}
</head>
<body>
  <a class="skip-link" href="#main">${ui.skip}</a>
  ${page.progress ? html`<div class="progress" aria-hidden="true"><span></span></div>` : ""}
  <header class="site-header">
    <nav class="container wide nav" aria-label="${ui.mainNav}">
      <a class="brand" href="${p}/" aria-label="stryker@segurity — ${ui.home}">stryker<span>@</span>segurity:~$</a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav-links">${ui.menu}</button>
      <ul class="nav-links" id="nav-links">
        ${link(`${p}/`, ui.home, true)}
        ${ctx.about[lang] ? link(ctx.about[lang], ui.about) : ""}
        ${nav[lang].map(type => link(sectionUrl(type, lang), SECTIONS[type][lang].nav))}
        ${link(`${p}/#contacto`, ui.contact, true)}
        <li><a class="lang" href="${switchUrl}" lang="${other}" hreflang="${other}" aria-label="${ui.langCode} — ${ui.viewIn}">${ui.langCode}</a></li>
      </ul>
    </nav>
  </header>
  ${page.private ? html`<p class="preview-banner">${ui.previewBanner}</p>` : ""}

  <main id="main" class="container ${page.wide ? "wide" : ""} ${page.plain ? "" : "page"}" tabindex="-1">
${page.body}
  </main>

  <footer class="site-footer">
    <div class="container ${page.wide ? "wide" : ""}">
      <span>© ${ctx.year} ${site.author}</span>
      <span>${ctx.feeds[lang] ? html`<a href="${ctx.feeds[lang]}">RSS</a> · ` : ""}${new URL(site.url).host}</span>
    </div>
  </footer>

  ${page.mermaid ? html`<script src="/js/vendor/mermaid.min.js?v=${version}" defer></script>` : ""}
  <script src="/js/main.js?v=${version}" defer></script>
</body>
</html>
`;
}
