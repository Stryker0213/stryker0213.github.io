// Markdown → HTML saneado, con índice, resaltado, figuras ampliables y diagramas Mermaid.
import { Marked } from "marked";
import hljs from "highlight.js";
import sanitizeHtml from "sanitize-html";
import { esc, html, isExternal, raw, slugify } from "./html.mjs";

const SANITIZE = {
  allowedTags: ["h2", "h3", "h4", "h5", "h6", "p", "br", "hr", "ul", "ol", "li", "blockquote", "pre", "code", "span", "div", "strong", "b", "em", "i", "del", "s", "sub", "sup",
    "kbd", "mark", "abbr", "a", "img", "figure", "figcaption", "table", "caption", "thead", "tbody", "tr", "th", "td", "details", "summary", "dl", "dt", "dd"],
  allowedAttributes: {
    "*": ["class", "id"], a: ["href", "title", "target", "rel"], abbr: ["title"], ol: ["start"], th: ["align", "scope"], td: ["align"],
    img: ["src", "srcset", "sizes", "alt", "title", "width", "height", "loading", "decoding"], div: ["tabindex", "role", "aria-label"], details: ["open"],
  },
  allowedSchemes: ["http", "https", "mailto"], allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => ({ tagName, attribs: isExternal(attribs.href ?? "") ? { ...attribs, target: "_blank", rel: "noopener noreferrer" } : attribs }),
  },
};

/** Descarta los apartados ## y ### que la plantilla dejó sin rellenar. */
export function dropEmptySections(tokens) {
  const isBlank = k => k.type === "space" || k.type === "def" || (k.type === "html" && !k.text.replace(/<!--[\s\S]*?-->/g, "").trim());
  const out = [];
  tokens.forEach((k, i) => {
    if (isBlank(k)) return;
    if (k.type === "heading") {
      const next = tokens.slice(i + 1).find(n => !isBlank(n));
      const later = tokens.slice(i + 1);
      const end = later.findIndex(n => n.type === "heading" && n.depth <= k.depth);
      const scope = end < 0 ? later : later.slice(0, end);
      if (!next || !scope.some(n => !isBlank(n) && n.type !== "heading")) return;
    }
    out.push(k);
  });
  return out;
}

const isAssetLink = href => !/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(href) && (!href.startsWith("/") || href.startsWith("/assets/"));

/** Figura con enlace a la imagen completa; el visor de main.js la amplía si hay JavaScript. */
export const figure = (img, alt, caption) => html`<figure><a class="zoom" href="${img.url}"><img src="${img.url}" ${img.srcset ? html`srcset="${img.srcset}" sizes="(max-width: 800px) 100vw, 760px"` : ""} alt="${alt}" width="${img.width}" height="${img.height}" loading="lazy" decoding="async"></a>${caption ? html`<figcaption>${caption}</figcaption>` : ""}</figure>`;

/**
 * blocks: { nombre: fn(heading) → html } para los marcadores [[nombre]] del texto.
 * Los que no se colocan a mano se devuelven sin usar para que la plantilla los añada al final.
 */
export async function renderMarkdown({ entry, body, assets, report, blocks = {} }) {
  const ids = new Set(["main", "toc"]), toc = [], placed = new Set();
  let mermaid = false, words = 0;

  const makeId = text => {
    const base = slugify(text) || "seccion";
    let id = base; for (let n = 2; ids.has(id); n++) id = `${base}-${n}`;
    ids.add(id); return id;
  };
  const heading = text => { const id = makeId(text); toc.push({ id, text, depth: 2 }); return html`<h2 id="${id}">${text}</h2>`; };

  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const inner = this.parser.parseInline(tokens), text = decode(sanitizeHtml(inner, { allowedTags: [] })), d = Math.max(depth, 2), id = makeId(text);
        if (d <= 3) toc.push({ id, text, depth: d });
        return `<h${d} id="${id}">${inner}</h${d}>\n`;
      },
      code({ text, lang: info }) {
        const name = (info ?? "").trim().split(/\s+/)[0].toLowerCase();
        if (name === "mermaid") { mermaid = true; return `<pre class="mermaid">${esc(text)}</pre>\n`; }
        const known = name && hljs.getLanguage(name);
        if (name && !known) report("warn", entry.file, `lenguaje de código desconocido "${name}": se muestra sin resaltar`);
        return `<pre><code class="hljs${known ? ` language-${esc(name)}` : ""}">${known ? hljs.highlight(text, { language: name }).value : esc(text)}</code></pre>\n`;
      },
      image({ href, text, title, asset }) {
        if (!asset) return "";
        return figure(asset, text, title).toString();
      },
      paragraph({ tokens }) {
        const inner = this.parser.parseInline(tokens);
        // Una imagen sola en su línea no va dentro de <p>.
        return tokens.every(k => k.type === "image" || (k.type === "text" && !k.text.trim())) ? inner + "\n" : `<p>${inner}</p>\n`;
      },
      checkbox({ checked }) { return checked ? "☑ " : "☐ "; },
      table(token) {
        const cell = (c, tag, scope = "") => `<${tag}${scope}${c.align ? ` align="${c.align}"` : ""}>${this.parser.parseInline(c.tokens)}</${tag}>`;
        const head = token.header.map(c => cell(c, "th", ' scope="col"')).join("");
        const rows = token.rows.map(r => `<tr>${r.map(c => cell(c, "td")).join("")}</tr>`).join("");
        const name = decode(sanitizeHtml(token.header.map(c => c.text).join(", "), { allowedTags: [] }));
        return `<div class="table-wrap" tabindex="0" role="region" aria-label="${esc(name)}"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>\n`;
      },
    },
  });

  const lexed = marked.lexer(body);
  const pending = [];
  marked.walkTokens(lexed, k => {
    if (k.type === "image") {
      if (isExternal(k.href) || /^[a-z]+:/i.test(k.href)) report("error", entry.file, `imagen externa no permitida: ${k.href}. Descárgala a public/assets/${entry.type}/${entry.slug}/`);
      else pending.push(Promise.resolve(assets.use(k.href, entry)).then(a => { if (a && a.kind !== "image") report("error", entry.file, `${k.href} no es una imagen`); else k.asset = a; }));
      if (!k.text.trim()) report(entry.listed && entry.editorial === "published" ? "error" : "warn", entry.file, `la imagen ${k.href} necesita texto alternativo: ![descripción](…)`);
    } else if (k.type === "link") {
      if (isAssetLink(k.href)) pending.push(Promise.resolve(assets.use(k.href, entry)).then(a => { if (a) k.href = a.url; }));
      else if (/^http:/i.test(k.href)) report("warn", entry.file, `enlace sin cifrar: ${k.href}`);
      else if (/^(?!https?:|mailto:)[a-z][a-z0-9+.-]*:/i.test(k.href)) report("error", entry.file, `esquema de enlace no permitido: ${k.href}`);
    } else if (k.type === "text" || k.type === "code" || k.type === "codespan") {
      if (!k.tokens) words += k.text.split(/\s+/).filter(Boolean).length;
    }
  });
  await Promise.all(pending);

  const parts = [];
  let group = [];
  const flush = () => { if (group.length) parts.push(sanitizeHtml(marked.parser(group), SANITIZE)); group = []; };
  for (const k of dropEmptySections(lexed)) {
    const mark = k.type === "paragraph" && /^\[\[([a-z]+)\]\]$/.exec(k.text.trim());
    if (!mark) { group.push(k); continue; }
    flush();
    if (!blocks[mark[1]]) report("error", entry.file, `marcador desconocido [[${mark[1]}]]. Disponibles: ${Object.keys(blocks).join(", ")}`);
    else if (!placed.has(mark[1])) { placed.add(mark[1]); parts.push(blocks[mark[1]](heading)); }
  }
  flush();
  for (const [name, fn] of Object.entries(blocks)) if (!placed.has(name)) parts.push(fn(heading));

  return { html: raw(parts.join("\n")), toc, mermaid, minutes: Math.max(1, Math.round(words / 200)) };
}

const decode = s => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
