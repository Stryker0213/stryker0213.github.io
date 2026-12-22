// Genera el sitio estático. Uso: node src/build.mjs [--preview]
//   producción  → dist/      solo contenido publicado y archivado
//   --preview   → .preview/  incluye borradores (nunca se despliega)
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LANGS, SECTIONS, t } from "./lib/i18n.mjs";
import { Assets } from "./lib/assets.mjs";
import { loadContent } from "./lib/content.mjs";
import { rss, sitemap } from "./lib/feeds.mjs";
import { html } from "./lib/html.mjs";
import { checkLinks, walk } from "./lib/linkcheck.mjs";
import { renderMarkdown } from "./lib/markdown.mjs";
import { categoryLabel } from "./templates/components.mjs";
import { entryBlocks, entryPage } from "./templates/entry.mjs";
import { entryUrl, layout, prefix, sectionUrl } from "./templates/layout.mjs";
import * as pages from "./templates/pages.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FEED_TYPES = ["blog", "research", "projects"];

export async function build({ root = ROOT, preview = false, out = path.join(root, preview ? ".preview" : "dist"), site, today = new Date().toISOString().slice(0, 10) } = {}) {
  site ??= (await import(path.join(ROOT, "site.config.mjs"))).default;
  const issues = [];
  const report = (level, file, msg) => issues.push({ level, file: path.isAbsolute(file) ? path.relative(root, file) : file, msg });
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });

  // ----- Fuentes: drafts/ solo se lee en vista previa -----
  const roots = [{ content: path.join(root, "content"), assets: path.join(root, "public", "assets") }];
  if (preview) roots.push({ content: path.join(root, "drafts"), assets: path.join(root, "drafts", "assets"), isPrivate: true });
  const library = loadContent({ roots, preview, report });
  const assets = new Assets({ roots, out, report });

  // ----- Estáticos (public/assets se publica por referencia, no se copia entero) -----
  const pub = path.join(ROOT, "public");
  for (const name of readdirSync(pub)) if (name !== "assets" && !name.startsWith(".")) cpSync(path.join(pub, name), path.join(out, name), { recursive: true });
  const nm = p => path.join(ROOT, "node_modules", p);
  mkdirSync(path.join(out, "fonts"), { recursive: true });
  cpSync(nm("@fontsource-variable/inter/files/inter-latin-wght-normal.woff2"), path.join(out, "fonts/inter.woff2"));
  cpSync(nm("@fontsource-variable/jetbrains-mono/files/jetbrains-mono-latin-wght-normal.woff2"), path.join(out, "fonts/jetbrains-mono.woff2"));
  writeFileSync(path.join(out, ".nojekyll"), "");
  const version = createHash("sha256").update(readFileSync(path.join(pub, "css/style.css"))).update(readFileSync(path.join(pub, "js/main.js"))).digest("hex").slice(0, 8);

  const { ogFromCover, ogImage } = await import("./lib/og.mjs");
  const og = (url, eyebrow, title) => ogImage({ out, url, eyebrow, title, author: site.author });

  // ----- Recursos de cada publicación -----
  const media = new Map();
  for (const e of library.entries) {
    const image = async ref => { const a = ref && await assets.use(ref, e); if (a && a.kind !== "image") report("error", e.file, `${ref} no es una imagen`); return a?.kind === "image" ? a : null; };
    e.coverImg = await image(e.cover);
    e.badgeImg = await image(e.badge);
    if (e.pdf) {
      const a = await assets.use(e.pdf, e);
      if (a && a.kind !== "pdf") report("error", e.file, `"pdf": ${e.pdf} no es un PDF`);
      e.pdfUrl = a?.url;
    }
    const gallery = [], downloads = [];
    for (const g of e.gallery ?? []) { const img = await image(g.src); if (img) gallery.push({ ...g, img }); }
    for (const d of e.downloads ?? []) { const asset = await assets.use(d.file, e); if (asset) downloads.push({ ...d, asset }); }
    media.set(e, { gallery, downloads });
  }

  // ----- Contexto común -----
  const about = {}, feeds = {}, nav = {}, defaultOg = {};
  for (const lang of LANGS) {
    const a = library.entries.find(e => e.type === "pages" && e.slug === "about" && e.lang === lang && e.listed);
    if (a) about[lang] = entryUrl(a);
    if (FEED_TYPES.some(type => library.entries.some(e => e.type === type && e.lang === lang && e.listed))) feeds[lang] = `${prefix(lang)}/feed.xml`;
    nav[lang] = Object.keys(SECTIONS).filter(type => !site.hideEmptySections || library.list(type, lang).length);
    defaultOg[lang] = await og(`/og/default-${lang}.png`, t(lang).heroEyebrow, site.author);
  }
  const ctx = { site, library, version, preview, about, feeds, nav, defaultOg, today, year: today.slice(0, 4) };
  const person = { "@type": "Person", name: site.author, url: site.url + "/", sameAs: [`https://github.com/${site.github.user}`] };

  // ----- Páginas -----
  const all = [];
  const both = fn => LANGS.map(lang => ({ lang, url: fn(lang) }));
  const emit = page => { all.push(page); };

  for (const lang of LANGS) {
    const ui = t(lang);
    emit({ lang, url: `${prefix(lang)}/`, alternates: both(l => `${prefix(l)}/`), title: ui.siteTitle, description: ui.siteDescription, body: pages.home(lang, ctx), plain: true,
      jsonld: [{ "@type": "WebSite", name: site.shortName, url: site.url + "/", inLanguage: lang }, person] });
    for (const type of Object.keys(SECTIONS)) {
      const S = SECTIONS[type][lang], count = library.list(type, lang).length, cert = type === "certifications";
      emit({ lang, url: sectionUrl(type, lang), alternates: both(l => sectionUrl(type, l)), title: `${S.title} — ${site.shortName}`, ogTitle: S.title, description: S.lead,
        noindex: !count, wide: !(type === "blog" || type === "research"), body: cert ? pages.certifications(lang, ctx) : pages.list(type, lang, ctx) });
    }
  }

  for (const e of library.entries) {
    if (e.type === "certifications") { if (e.body.trim()) report("warn", e.file, "el texto bajo los metadatos no se muestra en certificaciones; usa \"summary\""); continue; }
    const alternates = LANGS.map(l => library.translation(e, l)).filter(Boolean).map(x => ({ lang: x.lang, url: entryUrl(x) }));
    const base = { lang: e.lang, url: entryUrl(e), alternates, title: `${e.title} — ${site.shortName}`, ogTitle: e.title, description: e.summary ?? "", updated: e.updated,
      noindex: e.editorial !== "published", private: preview && e.editorial !== "published" && e.editorial !== "archived" };
    if (e.type === "pages") {
      const rendered = await renderMarkdown({ entry: e, body: e.body, assets, report });
      emit({ ...base, body: pages.simple(e, rendered), mermaid: rendered.mermaid, jsonld: e.slug === "about" ? [{ "@type": "ProfilePage", mainEntity: person }] : [] });
      continue;
    }
    e.date ??= today; e.summary ??= ""; // solo ocurre en borradores incompletos dentro de la vista previa
    const m = media.get(e);
    const rendered = await renderMarkdown({ entry: e, body: e.body, assets, report, blocks: entryBlocks(e, e.lang, m) });
    const view = entryPage(e, rendered, m, ctx);
    const S = SECTIONS[e.type][e.lang], ogUrl = `/og/${e.type}-${e.slug}-${e.lang}.png`;
    const image = e.coverImg ? await ogFromCover({ out, url: ogUrl, file: e.coverImg.src }) : await og(ogUrl, categoryLabel(e, e.lang) || S.title, e.title);
    const url = site.url + base.url;
    const jsonld = [
      e.type === "tools"
        ? { "@type": "SoftwareSourceCode", name: e.title, description: e.summary, url, programmingLanguage: e.language, codeRepository: e.github, license: e.license, version: e.version, datePublished: e.date, dateModified: e.updated ?? e.date, author: person, inLanguage: e.lang }
        : { "@type": e.type === "blog" ? "BlogPosting" : "TechArticle", headline: e.title, description: e.summary, url, mainEntityOfPage: url, image: site.url + image, datePublished: e.date, dateModified: e.updated ?? e.date,
          author: e.author && e.author !== site.author ? { "@type": "Person", name: e.author } : person, inLanguage: e.lang, keywords: [...(e.tags ?? []), ...(e.technologies ?? [])].join(", ") || undefined },
      { "@type": "BreadcrumbList", itemListElement: [[t(e.lang).home, `${prefix(e.lang)}/`], [S.title, sectionUrl(e.type, e.lang)], [e.title, base.url]].map(([name, u], i) => ({ "@type": "ListItem", position: i + 1, name, item: site.url + u })) },
    ];
    emit({ ...base, body: view.body, wide: view.hasToc, mermaid: rendered.mermaid, progress: true, og: image, ogType: "article", date: e.date, jsonld,
      // Sin traducción, el selector lleva al listado del otro idioma, donde la publicación sigue disponible.
      fallback: sectionUrl(e.type, LANGS.find(l => l !== e.lang)) });
  }

  const write = (file, text) => { const dest = path.join(out, file); mkdirSync(path.dirname(dest), { recursive: true }); writeFileSync(dest, String(text)); };
  for (const p of all) {
    const file = path.join(p.url, "index.html");
    if (existsSync(path.join(out, file))) report("error", file, "dos páginas generan la misma dirección");
    write(file, layout(p, ctx));
  }
  write("404.html", layout({ lang: "es", url: "/404.html", title: `404 — ${site.shortName}`, description: t("es").notFoundText, noindex: true, body: pages.notFound("es") }, ctx));
  if (all.some(p => p.mermaid)) { mkdirSync(path.join(out, "js/vendor"), { recursive: true }); cpSync(nm("mermaid/dist/mermaid.min.js"), path.join(out, "js/vendor/mermaid.min.js")); }

  // ----- Direcciones anteriores: /blog.html y /post.html?slug=… siguen funcionando -----
  const moved = target => html`<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'">
<meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${t("es").moved}</title><meta name="robots" content="noindex">
${target === "blog" ? html`<meta http-equiv="refresh" content="0; url=/blog/">` : html`<script src="/js/redirect.js"></script>`}</head>
<body><p>${t("es").moved} <a href="/blog/">Blog</a></p></body></html>
`;
  write("blog.html", moved("blog"));
  write("post.html", moved("post"));

  // ----- SEO -----
  const indexable = all.filter(p => !p.noindex);
  const canonical = new Set(indexable.map(p => p.url));
  write("sitemap.xml", sitemap(site, indexable.map(p => ({ url: p.url, lastmod: p.updated ?? p.date, alternates: (p.alternates ?? []).filter(a => canonical.has(a.url)) }))));
  write("robots.txt", preview ? "User-agent: *\nDisallow: /\n" : `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`);
  for (const lang of LANGS) if (feeds[lang]) {
    const items = library.entries.filter(e => FEED_TYPES.includes(e.type) && e.lang === lang && e.listed).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30).map(e => ({ ...e, url: entryUrl(e) }));
    write(feeds[lang], rss(site, { lang, title: `${site.shortName} — ${t(lang).feedTitle}`, description: t(lang).siteDescription, home: `${prefix(lang)}/`, self: feeds[lang], items }));
  }

  // ----- Comprobaciones finales -----
  const links = checkLinks(out, site.url);
  for (const b of links.broken) report("error", b.page, `enlace roto ${b.ref}: ${b.why}`);
  for (const r of roots) if (existsSync(r.assets)) for (const f of walk(r.assets)) if (!path.basename(f).startsWith(".") && !assets.used.has(f)) report("warn", f, "recurso no usado por ninguna página visible: no se publica");

  return { out, issues, errors: issues.filter(i => i.level === "error"), pages: all, library, external: links.external };
}

export function printIssues(issues) {
  for (const i of issues) console[i.level === "error" ? "error" : "warn"](`${i.level === "error" ? "✖ ERROR" : "▲ aviso"}  ${i.file}: ${i.msg}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const preview = process.argv.includes("--preview");
  const r = await build({ preview });
  printIssues(r.issues);
  if (r.errors.length) {
    // Un sitio con errores no debe poder desplegarse por descuido.
    if (!preview) rmSync(r.out, { recursive: true, force: true });
    console.error(`\nCompilación detenida: ${r.errors.length} error(es).`);
    process.exit(1);
  }
  console.log(`✔ ${r.pages.length} páginas en ${path.relative(process.cwd(), r.out) || "."}/ (${r.library.entries.filter(e => e.listed).length} publicaciones${preview ? ", borradores incluidos" : ""})`);
}
