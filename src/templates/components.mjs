// Componentes reutilizables: insignias, tarjetas, elementos de lista y barra de filtros.
import { html, isExternal, raw, slugify } from "../lib/html.mjs";
import { formatDate, label, t } from "../lib/i18n.mjs";
import { entryUrl } from "./layout.mjs";

export const time = (iso, lang) => html`<time datetime="${iso}">${formatDate(iso, lang)}</time>`;
export const tags = list => list?.length ? html`<ul class="tags">${list.map(x => html`<li class="tag">${x}</li>`)}</ul>` : "";
export const ext = (href, text, lang, cls = "") => isExternal(href)
  ? html`<a${cls ? html` class="${cls}"` : ""} href="${href}" target="_blank" rel="noopener noreferrer">${text}<span class="sr-only"> ${t(lang).external}</span></a>`
  : html`<a${cls ? html` class="${cls}"` : ""} href="${href}">${text}</a>`;

export const categoryLabel = (e, lang) => e.category ? label(e.type === "blog" ? "blogCategory" : "securityCategory", e.category, lang) : "";
const techs = e => [...(e.technologies ?? []), ...(e.type === "tools" && e.language ? [e.language] : []), ...(e.type === "labs" ? e.tools ?? [] : [])];

export const badges = (e, lang) => {
  const ui = t(lang);
  const out = [
    e.status && html`<span class="badge status-${e.status}">${label("status", e.status, lang)}</span>`,
    e.level && html`<span class="badge">${label("level", e.level, lang)}</span>`,
    e.lang !== lang && html`<span class="badge">${ui.onlyIn}</span>`,
    e.editorial !== "published" && html`<span class="badge badge-warn">${label("editorial", e.editorial, lang)}</span>`,
  ].filter(Boolean);
  return out.length ? html`<div class="badges">${out}</div>` : "";
};

/** Atributos que usa el buscador de main.js. Solo existen en el HTML de contenido publicado. */
const facets = (e, lang) => {
  const search = [e.title, e.summary, categoryLabel(e, lang), ...techs(e), ...(e.tags ?? [])].join(" ");
  return html`data-item data-search="${search}" data-category="${e.category}" data-status="${e.status}" data-level="${e.level}" data-tech="${techs(e).map(slugify).join("|")}" data-tag="${(e.tags ?? []).map(slugify).join("|")}" data-published="${e.date}" data-updated="${e.updated ?? e.date}"`;
};

export function card(e, lang, { level = 2 } = {}) {
  const ui = t(lang), url = entryUrl(e), H = raw(`h${level}`), foreign = e.lang !== lang ? html` lang="${e.lang}"` : "";
  const links = [e.github && ext(e.github, "GitHub", lang), e.pdfUrl && html`<a href="${e.pdfUrl}">${ui.pdfDoc}</a>`, e.docs && ext(e.docs, ui.docs, lang), e.demo && ext(e.demo, ui.demo, lang)].filter(Boolean);
  return html`<article class="card" ${facets(e, lang)}>
  ${e.coverImg ? html`<img class="card-cover" src="${e.coverImg.url}" ${e.coverImg.srcset ? html`srcset="${e.coverImg.srcset}" sizes="(max-width: 700px) 100vw, 360px"` : ""} alt="" width="${e.coverImg.width}" height="${e.coverImg.height}" loading="lazy" decoding="async">` : ""}
  ${e.category ? html`<p class="card-kicker">${categoryLabel(e, lang)}</p>` : ""}
  <${H}${foreign}><a href="${url}">${e.title}</a></${H}>
  <p${foreign}>${e.summary}</p>
  ${badges(e, lang)}
  ${tags(techs(e))}
  <div class="meta"><span>${ui.published} ${time(e.date, lang)}</span>${e.updated ? html`<span>${ui.updated} ${time(e.updated, lang)}</span>` : ""}</div>
  ${e.type === "projects" || links.length ? html`<div class="card-links">${e.type === "projects" ? html`<a href="${url}" aria-label="${ui.viewProject}: ${e.title}">${ui.viewProject} →</a>` : ""}${links}</div>` : ""}
</article>`;
}

export function postItem(e, lang, { level = 2 } = {}) {
  const H = raw(`h${level}`), foreign = e.lang !== lang ? html` lang="${e.lang}"` : "";
  return html`<li class="post-item" ${facets(e, lang)}>
  ${time(e.date, lang)}
  <${H}${foreign}><a class="title" href="${entryUrl(e)}">${e.title}</a></${H}>
  <p${foreign}>${e.summary}</p>
  ${badges(e, lang)}
  ${tags(e.tags)}
</li>`;
}

/** Solo ofrece opciones que existen en el contenido publicado. Oculta hasta que main.js la activa. */
export function filterBar(items, lang) {
  const ui = t(lang);
  const facet = (name, text, get) => {
    const opts = new Map();
    for (const e of items) for (const [v, l] of get(e)) if (v) opts.set(v, l);
    if (opts.size < 2) return "";
    return html`<label>${text}<select data-filter="${name}"><option value="">${ui.all}</option>${[...opts].sort((a, b) => a[1].localeCompare(b[1])).map(([v, l]) => html`<option value="${v}">${l}</option>`)}</select></label>`;
  };
  return html`<div class="filters" role="search" data-filters data-one="${ui.result}" data-many="${ui.results}" hidden>
  <label class="filter-search">${ui.search}<input type="search" data-filter="q" placeholder="${ui.searchPlaceholder}" autocomplete="off"></label>
  ${facet("category", ui.category, e => [[e.category, categoryLabel(e, lang)]])}
  ${facet("tech", ui.tech, e => techs(e).map(x => [slugify(x), x]))}
  ${facet("status", ui.status, e => [[e.status, label("status", e.status, lang)]])}
  ${facet("level", ui.level, e => [[e.level, label("level", e.level, lang)]])}
  ${items[0]?.type === "blog" || items[0]?.type === "research" ? facet("tag", ui.tag, e => (e.tags ?? []).map(x => [slugify(x), x])) : ""}
  <label>${ui.sort}<select data-filter="sort"><option value="published">${ui.sortPublished}</option><option value="updated">${ui.sortUpdated}</option></select></label>
  <div class="filter-foot"><span role="status" data-count></span><button type="button" class="link-button" data-clear>${ui.clear}</button></div>
</div>
<p class="status" data-empty hidden>${ui.noResults}</p>`;
}

export const sectionHead = (title, href, text, external) => html`<div class="section-head"><h2>${title}</h2>${href ? external ? ext(href, text, external) : html`<a href="${href}" aria-label="${text.replace(" →", "")}: ${title}">${text}</a>` : ""}</div>`;
