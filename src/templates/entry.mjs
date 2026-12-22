// Página individual de proyectos, laboratorios, investigaciones, herramientas y artículos.
import { html } from "../lib/html.mjs";
import { SECTIONS, label, t } from "../lib/i18n.mjs";
import { figure } from "../lib/markdown.mjs";
import { badges, categoryLabel, ext, postItem, tags, time } from "./components.mjs";
import { sectionUrl } from "./layout.mjs";

const table = (name, heads, rows) => {
  // Las columnas sin ningún dato no se muestran.
  const keep = heads.map((_, i) => rows.some(r => r[i]));
  const pick = r => r.filter((_, i) => keep[i]);
  return html`<div class="table-wrap" tabindex="0" role="region" aria-label="${name}"><table><thead><tr>${pick(heads).map(h => html`<th scope="col">${h}</th>`)}</tr></thead><tbody>${rows.map(r => html`<tr>${pick(r).map(c => html`<td>${c}</td>`)}</tr>`)}</tbody></table></div>`;
};
const bullets = items => html`<ul>${items.map(x => html`<li>${x}</li>`)}</ul>`;

const FRAMEWORKS = {
  mitre: ["MITRE ATT&CK", id => {
    const [base, sub] = id.split(".");
    const kind = { TA: "tactics", T: "techniques", M: "mitigations", G: "groups", S: "software" }[/^TA|^./.exec(base)[0]];
    return `https://attack.mitre.org/${kind}/${base}/${sub ? sub + "/" : ""}`;
  }],
  nistCsf: ["NIST Cybersecurity Framework"], owasp: ["OWASP"], cis: ["CIS Controls"], iso27001: ["ISO/IEC 27001"],
  cve: ["CVE", id => `https://www.cve.org/CVERecord?id=${id}`], cwe: ["CWE", id => `https://cwe.mitre.org/data/definitions/${id.slice(4)}.html`],
};

function frameworks(f, lang) {
  const ui = t(lang);
  const groups = Object.entries(FRAMEWORKS).filter(([k]) => f[k]?.length).map(([k, [name, link]]) => html`<h3>${name}</h3>${table(name, [ui.reference, ui.name, ui.detail],
    f[k].map(x => { const url = x.url ?? link?.(x.id); return [url ? ext(url, x.id, lang) : x.id, x.name, x.note]; }))}`);
  if (f.cvss?.length) groups.push(html`<h3>CVSS</h3>${table("CVSS", ["CVE", ui.version, ui.score, ui.vector, ui.source],
    f.cvss.map(x => [x.cve, x.version, x.score.toFixed(1), html`<code>${x.vector}</code>`, x.url ? ext(x.url, x.source, lang) : x.source]))}`);
  return groups;
}

/** Bloques generados desde el Frontmatter. Se colocan con [[nombre]] en el texto o, si no, al final. */
export function entryBlocks(e, lang, media) {
  const ui = t(lang), out = {};
  const add = (name, data, title, render) => { out[name] = heading => data?.length ? html`${heading(title)}${render(data)}` : ""; };
  const pairs = title => d => table(title, [ui.name, ui.description], d.map(x => [x.name, x.description]));
  if (e.type === "tools") {
    add("features", e.features, ui.features, bullets);
    add("compatibility", e.compatibility, ui.compatibility, bullets);
    add("dependencies", e.dependencies, ui.dependencies, bullets);
  }
  if (e.type === "labs") {
    add("machines", e.machines, ui.machines, d => table(ui.machines, [ui.name, ui.os, ui.role, ui.resources], d.map(x => [x.name, x.os, x.role, x.resources])));
    add("services", e.services, ui.services, pairs(ui.services));
    add("components", e.components, ui.components, pairs(ui.components));
    add("tools", e.tools, ui.labTools, bullets);
  }
  if (e.type === "research") add("timeline", e.timeline, ui.timeline, d => html`<ol class="timeline">${d.map(x => html`<li><span class="mono">${x.date}</span> ${x.event}</li>`)}</ol>`);
  const fw = e.frameworks ? frameworks(e.frameworks, lang) : [];
  add("frameworks", fw, ui.frameworks, d => html`${d}`);
  add("gallery", media.gallery, ui.gallery, d => html`<div class="gallery">${d.map(g => figure(g.img, g.alt, g.caption))}</div>`);
  add("downloads", media.downloads, ui.documents, d => html`<ul class="downloads">${d.map(x => html`<li><a href="${x.asset.url}" ${x.asset.kind === "pdf" ? "" : html`download`}>${x.title}</a>${x.description ? html` — ${x.description}` : ""}
    ${x.asset.kind === "pdf" ? html`<details class="pdf"><summary>${ui.preview} ${x.title}</summary><iframe title="${x.title}" data-src="${x.asset.url}"></iframe></details>` : ""}</li>`)}</ul>`);
  const history = e.changelog && [...e.changelog].sort((a, b) => b.date.localeCompare(a.date));
  add("changelog", history, e.type === "tools" ? ui.versions : e.type === "labs" ? ui.labChanges : ui.changelog,
    d => html`<ol class="timeline">${d.map(x => html`<li><span class="mono">${time(x.date, lang)}${x.version ? ` · v${x.version}` : ""}</span> ${x.text}</li>`)}</ol>`);
  return out;
}

export function entryPage(e, rendered, media, ctx) {
  const { lang } = e, ui = t(lang), S = SECTIONS[e.type][lang];
  const info = [
    [ui.kind, e.kind && label("researchKind", e.kind, lang)], [ui.category, categoryLabel(e, lang)], [ui.status, e.status && label("status", e.status, lang)],
    [ui.level, e.level && label("level", e.level, lang)], [ui.language, e.language], [ui.version, e.version], [ui.license, e.license],
    [ui.technologies, e.technologies?.join(", ")], [ui.author, e.type === "research" ? e.author ?? ctx.site.author : e.author],
  ].filter(([, v]) => v);
  const links = [e.github && ext(e.github, e.type === "tools" ? ui.repo : "GitHub", lang, "btn"), e.demo && ext(e.demo, ui.demo, lang, "btn"),
    e.docs && ext(e.docs, ui.docs, lang, "btn"), e.pdfUrl && html`<a class="btn" href="${e.pdfUrl}">${ui.pdfDoc}</a>`].filter(Boolean);
  const related = ctx.library.related(e, lang);
  const toc = rendered.toc.length >= 3 ? html`<nav class="toc" id="toc" aria-label="${ui.toc}"><details open><summary>${ui.toc}</summary><ol>${rendered.toc.map(h => html`<li class="toc-${h.depth}"><a href="#${h.id}">${h.text}</a></li>`)}</ol></details></nav>` : "";

  return { hasToc: Boolean(toc), body: html`    <a class="back" href="${sectionUrl(e.type, lang)}">← ${S.nav === "Lab" ? S.title : S.nav}</a>
    <article class="entry${toc ? " has-toc" : ""}">
      <header class="entry-head">
        <p class="post-date">${time(e.date, lang)}${e.updated ? html` · ${ui.updatedOn} ${time(e.updated, lang)}` : ""} · ${rendered.minutes} ${ui.minRead}</p>
        <h1>${e.title}</h1>
        <p class="page-lead">${e.summary}</p>
        ${e.type === "blog" ? "" : badges(e, lang)}
        ${tags(e.tags)}
        ${e.editorial === "archived" ? html`<p class="notice">${ui.archived}</p>` : ""}
        ${links.length ? html`<div class="actions">${links}</div>` : ""}
        ${e.coverImg ? html`<img class="cover" src="${e.coverImg.url}" ${e.coverImg.srcset ? html`srcset="${e.coverImg.srcset}" sizes="(max-width: 800px) 100vw, 760px"` : ""} alt="${e.coverAlt}" width="${e.coverImg.width}" height="${e.coverImg.height}">` : ""}
        ${e.type !== "blog" && info.length ? html`<section class="info" aria-label="${ui.generalInfo}"><dl>${info.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl></section>` : ""}
      </header>
      ${toc}
      <div class="prose" data-article>${rendered.html}</div>
    </article>
    ${related.length ? html`<aside class="related" aria-labelledby="related"><h2 id="related">${ui.related}</h2><ul class="post-list">${related.map(x => postItem(x, lang, { level: 3 }))}</ul></aside>` : ""}` };
}
