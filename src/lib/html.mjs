// Plantillas con escape automático: todo valor interpolado se escapa salvo que venga de html`` o raw().
class Safe {
  constructor(s) { this.s = s; }
  toString() { return this.s; }
}
const MAP = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = v => String(v).replace(/[&<>"']/g, c => MAP[c]);
export const raw = s => new Safe(String(s));

function value(v) {
  if (v === null || v === undefined || v === false || v === true) return "";
  if (Array.isArray(v)) return v.map(value).join("");
  return v instanceof Safe ? v.s : esc(v);
}

export function html(strings, ...vals) {
  return new Safe(strings.reduce((out, s, i) => out + s + (i < vals.length ? value(vals[i]) : ""), ""));
}

/** JSON seguro dentro de <script>: "<" no puede cerrar la etiqueta. */
export const jsonScript = obj => raw(JSON.stringify(obj).replace(/</g, "\\u003c"));

export const slugify = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

export const isExternal = href => /^(https?:)?\/\//i.test(href);
