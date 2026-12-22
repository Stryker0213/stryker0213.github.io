// Portada, listados, certificaciones y páginas simples.
import { html } from "../lib/html.mjs";
import { SECTIONS, t } from "../lib/i18n.mjs";
import { card, ext, filterBar, postItem, sectionHead, tags, time } from "./components.mjs";
import { prefix, sectionUrl } from "./layout.mjs";

export function certGroups(library, lang) {
  const all = library.list("certifications", lang), of = k => all.filter(e => e.kind === k);
  return { obtained: of("certification"), courses: of("course"), preparing: of("in-preparation") };
}

/** Indicadores: se cuentan sobre lo publicado. Un indicador en cero no se muestra. */
export function stats(library, lang, today) {
  return Object.entries({
    projects: library.list("projects", lang).filter(e => e.status === "completed").length,
    labs: library.list("labs", lang).length,
    research: library.list("research", lang).length,
    tools: library.list("tools", lang).length,
    certifications: certGroups(library, lang).obtained.filter(e => !e.expires || e.expires >= today).length,
  }).filter(([, n]) => n > 0);
}

export function home(lang, ctx) {
  const { library, site } = ctx, ui = t(lang), n = site.latest, S = type => SECTIONS[type][lang];
  const projects = library.list("projects", lang);
  const featured = projects.filter(e => e.featured), latest = projects.filter(e => !e.featured).slice(0, n.projects);
  const research = library.list("research", lang).slice(0, n.research), tools = library.list("tools", lang).slice(0, n.tools);
  const posts = library.list("blog", lang).slice(0, n.blog), certs = certGroups(library, lang).obtained.slice(0, n.certifications);
  const numbers = stats(library, lang, ctx.today);
  const gh = `https://github.com/${site.github.user}`;

  return html`    <div class="hero">
      <p class="eyebrow">${ui.heroEyebrow}</p>
      <h1>${ui.heroTitle}</h1>
      <p>${ui.heroText}</p>
      <div class="actions">
        <a class="btn btn-primary" href="${projects.length ? sectionUrl("projects", lang) : "#proyectos"}">${ui.seeProjects}</a>
        <a class="btn" href="${sectionUrl("blog", lang)}">${ui.readBlog}</a>
      </div>
      ${numbers.length ? html`<ul class="stats" aria-label="${ui.statsTitle}">${numbers.map(([k, v]) => html`<li><strong>${v}</strong> ${ui.stats[k][v === 1 ? 0 : 1]}</li>`)}</ul>` : ""}
    </div>

    <section id="proyectos">
      ${projects.length ? sectionHead(S("projects").title, sectionUrl("projects", lang), ui.seeAll) : sectionHead(S("projects").title, gh, ui.seeAllGithub, lang)}
      ${featured.length ? html`<h3 class="sub">${ui.featured}</h3><div class="grid">${featured.map(e => card(e, lang, { level: 4 }))}</div>` : ""}
      ${latest.length ? html`<h3 class="sub">${ui.latestProjects}</h3><div class="grid">${latest.map(e => card(e, lang, { level: 4 }))}</div>` : ""}
      ${projects.length ? html`<h3 class="sub">${ui.reposTitle}</h3>` : ""}
      <p class="lead">${ui.reposLead}</p>
      <div id="repos" class="grid" data-user="${site.github.user}" data-max="${site.github.maxRepos}" data-hide-forks="${String(site.github.hideForks)}" data-hide="${site.github.hideRepos.join(",")}" data-level="${projects.length ? 4 : 3}">
        <p class="status">${ext(gh, ui.reposNoJs, lang)}</p>
      </div>
    </section>

    ${research.length ? html`<section id="investigaciones">${sectionHead(ui.latestResearch, sectionUrl("research", lang), ui.seeAll)}<ul class="post-list">${research.map(e => postItem(e, lang, { level: 3 }))}</ul></section>` : ""}
    ${tools.length ? html`<section id="herramientas">${sectionHead(S("tools").title, sectionUrl("tools", lang), ui.seeAll)}<div class="grid">${tools.map(e => card(e, lang, { level: 3 }))}</div></section>` : ""}
    ${posts.length ? html`<section id="blog">${sectionHead(ui.latestPosts, sectionUrl("blog", lang), ui.seeAll)}<ul class="post-list">${posts.map(e => postItem(e, lang, { level: 3 }))}</ul></section>` : ""}
    ${certs.length ? html`<section id="certificaciones">${sectionHead(ui.obtained, sectionUrl("certifications", lang), ui.seeAll)}<div class="grid">${certs.map(e => certCard(e, lang, ctx, false))}</div></section>` : ""}

    <section id="contacto">
      <div class="section-head"><h2>${ui.contact}</h2></div>
      <p class="lead">${ui.contactLead}</p>
      <div class="contact-links">${site.contact.map(c => ext(c.url, typeof c.label === "string" ? c.label : c.label[lang], lang, "btn"))}</div>
    </section>`;
}

export function list(type, lang, ctx) {
  const items = ctx.library.list(type, lang), S = SECTIONS[type][lang], ui = t(lang);
  const rows = type === "blog" || type === "research";
  return html`    ${S.nav !== S.title && html`<p class="eyebrow">${S.nav}</p>`}
    <h1>${S.title}</h1>
    <p class="page-lead">${S.lead}</p>
    ${!items.length ? empty(type, S, ctx, lang, ui) : html`${items.length >= ctx.site.minItemsForFilters ? filterBar(items, lang) : ""}
    ${rows ? html`<ul class="post-list" data-list>${items.map(e => postItem(e, lang))}</ul>` : html`<div class="grid" data-list>${items.map(e => card(e, lang))}</div>`}`}`;
}

const empty = (type, S, ctx, lang, ui) => html`<div class="empty"><p>${S.empty}</p>${type === "projects" ? html`<p>${ext(`https://github.com/${ctx.site.github.user}`, ui.seeAllGithub, lang)}</p>` : ""}</div>`;

function certCard(e, lang, ctx, full = true) {
  const ui = t(lang), done = e.kind !== "in-preparation", foreign = e.lang !== lang ? html` lang="${e.lang}"` : "";
  const expired = e.expires && e.expires < ctx.today;
  return html`<article class="card cert"${full ? html` id="${e.slug}"` : ""}>
  ${e.badgeImg ? html`<img class="cert-badge" src="${e.badgeImg.url}" alt="${ui.badge} ${e.title}" width="${e.badgeImg.width}" height="${e.badgeImg.height}" loading="lazy" decoding="async">` : ""}
  <h3${foreign}>${e.title}</h3>
  <p>${ui.issuer} ${e.issuer}</p>
  ${full && e.summary ? html`<p${foreign}>${e.summary}</p>` : ""}
  ${!done ? html`<div class="badges"><span class="badge badge-warn">${ui.preparing.split(" ").slice(-2).join(" ")}</span></div>` : ""}
  ${e.expires ? html`<div class="badges"><span class="badge badge-warn" data-expires="${e.expires}"${expired ? "" : html` hidden`}>${ui.expired}</span></div>` : ""}
  ${done ? html`<div class="meta"><span>${e.kind === "course" ? ui.completed : ui.issued}: ${time(e.issued, lang)}</span>${e.expires ? html`<span>${ui.expires}: ${time(e.expires, lang)}</span>` : ""}</div>` : ""}
  ${full && e.credentialId ? html`<p class="mono">${ui.credential}: ${e.credentialId}</p>` : ""}
  ${full && e.skills?.length ? html`<h4 class="sr-only">${ui.skills}</h4>${tags(e.skills)}` : ""}
  ${e.verifyUrl ? html`<div class="card-links">${ext(e.verifyUrl, ui.verify, lang)}</div>` : ""}
</article>`;
}

export function certifications(lang, ctx) {
  const S = SECTIONS.certifications[lang], ui = t(lang), g = certGroups(ctx.library, lang);
  const block = (title, items, note) => items.length ? html`<section><div class="section-head"><h2>${title}</h2></div>${note ? html`<p class="lead">${note}</p>` : ""}<div class="grid">${items.map(e => certCard(e, lang, ctx))}</div></section>` : "";
  const any = g.obtained.length + g.courses.length + g.preparing.length;
  return html`    <p class="eyebrow">${S.nav}</p>
    <h1>${S.title}</h1>
    <p class="page-lead">${S.lead}</p>
    ${any ? html`${block(ui.obtained, g.obtained)}${block(ui.courses, g.courses)}${block(ui.preparing, g.preparing, ui.preparingNote)}` : html`<div class="empty"><p>${S.empty}</p></div>`}`;
}

export const simple = (e, rendered) => html`    <h1>${e.title}</h1>
    <p class="page-lead">${e.summary}</p>
    <div class="prose">${rendered.html}</div>`;

export const notFound = lang => html`    <p class="eyebrow">404</p>
    <h1>${t(lang).notFound}</h1>
    <p class="page-lead">${t(lang).notFoundText}</p>
    <p><a class="btn" href="${prefix(lang)}/">${t(lang).goHome}</a></p>`;
