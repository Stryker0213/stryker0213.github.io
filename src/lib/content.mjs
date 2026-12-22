// Lee content/ (y drafts/ en vista previa), separa el Frontmatter y valida.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseDocument } from "yaml";
import { SCHEMAS, TYPES, validate } from "./schema.mjs";
import { scanSensitive } from "./security.mjs";

const FILE = /^([a-z0-9]+(?:-[a-z0-9]+)*)(\.en)?\.md$/;

export function parseFile(text) {
  const m = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/.exec(text);
  if (!m) return { data: {}, body: text, error: "falta el bloque de metadatos entre --- al inicio del archivo" };
  const doc = parseDocument(m[1]); // esquema YAML 1.2 "core": sin etiquetas ejecutables; las fechas quedan como texto
  if (doc.errors.length) return { data: {}, body: m[2], error: "YAML inválido: " + doc.errors[0].message.split("\n")[0] };
  const data = doc.toJS({ maxAliasCount: 20 });
  return { data: data && typeof data === "object" && !Array.isArray(data) ? data : {}, body: m[2] };
}

/**
 * roots: [{ content, assets, isPrivate }]
 * Regla editorial: producción = published + archived. La vista previa muestra todo.
 */
export function loadContent({ roots, preview, report }) {
  const entries = [];
  const ids = new Set(); // todos los tipo/slug conocidos, publicados o no
  const seen = new Map();

  for (const root of roots) for (const type of TYPES) {
    const dir = path.join(root.content, type);
    if (!existsSync(dir)) continue;
    for (const item of readdirSync(dir, { withFileTypes: true })) {
      if (item.name.startsWith(".")) continue;
      const file = path.join(dir, item.name);
      const m = item.isFile() && FILE.exec(item.name);
      if (!m) { report("error", file, "nombre no válido: usa mi-slug.md o mi-slug.en.md (minúsculas, números y guiones), sin subcarpetas"); continue; }

      const text = readFileSync(file, "utf8");
      const { data, body, error } = parseFile(text);
      const [, slug] = m, lang = m[2] ? "en" : "es", id = `${type}/${slug}`;
      const editorial = data.editorial;
      const isPublic = editorial === "published" || editorial === "archived";
      const visible = preview || isPublic;
      ids.add(id);

      // Todo lo que está en content/ ya es visible en un repositorio público, sea cual sea su estado.
      const ips = Array.isArray(data.allowPublicIPs) ? data.allowPublicIPs : [];
      for (const s of scanSensitive(text, ips)) report(root.isPrivate && !isPublic ? "warn" : "error", file, "información sensible — " + s);

      const knownState = SCHEMAS[type].editorial.values.includes(editorial);
      const issues = error ? [{ kind: "invalid", msg: error }] : validate(type, data);
      if (!error && isPublic && /^\s*TODO\b/m.test(body)) issues.push({ kind: "incomplete", msg: "el texto todavía contiene TODO de la plantilla" });
      let broken = Boolean(error);
      for (const { kind, msg } of issues) {
        // Un borrador incompleto nunca bloquea la publicación del resto del sitio.
        const level = isPublic || !knownState || (kind === "invalid" && preview) ? "error" : "warn";
        if (kind === "invalid") broken = true;
        report(level, file, msg);
      }
      if (!visible || broken) continue;
      if (!isPublic && !root.isPrivate) report("warn", file, `estado "${editorial}" dentro de content/: no sale en la web, pero sí se ve en GitHub si haces commit. Usa drafts/ si debe ser privado`);

      const key = `${id}.${lang}`;
      if (seen.has(key)) { report("error", file, `duplicado de ${seen.get(key)}`); continue; }
      seen.set(key, file);
      entries.push({ type, slug, lang, id, file, body, ...data, data, title: data.title ?? slug, listed: preview || editorial === "published" });
    }
  }
  for (const e of entries) for (const r of e.related ?? []) {
    if (!ids.has(r)) report("error", e.file, `"related": no existe ${r}`);
    else if (!entries.some(x => x.id === r && x.listed)) report("warn", e.file, `"related": ${r} no está publicado; se omite`);
  }
  return new Library(entries);
}

const order = e => e.date ?? e.issued ?? "";
export class Library {
  constructor(entries) { this.entries = entries; }
  /** Otras versiones de idioma de la misma publicación. */
  translation(e, lang) { return this.entries.find(x => x.id === e.id && x.lang === lang); }
  find(id, lang) {
    const all = this.entries.filter(e => e.id === id && e.listed);
    return all.find(e => e.lang === lang) ?? all[0];
  }
  /** Una entrada por publicación, en el idioma pedido o, si no existe, en el otro. */
  list(type, lang) {
    const slugs = [...new Set(this.entries.filter(e => e.type === type && e.listed).map(e => e.id))];
    return slugs.map(id => this.find(id, lang)).sort((a, b) => order(b).localeCompare(order(a)) || a.title.localeCompare(b.title));
  }
  /** Primero lo declarado en "related"; después, coincidencias reales de etiquetas, tecnologías o categoría. */
  related(e, lang, max = 3) {
    const explicit = (e.related ?? []).map(id => this.find(id, lang)).filter(Boolean);
    // La relación vale en ambos sentidos: un laboratorio muestra los proyectos que lo citan.
    const inverse = this.entries.filter(x => x.listed && x.id !== e.id && x.related?.includes(e.id)).map(x => this.find(x.id, lang));
    const terms = x => new Set([...(x.tags ?? []), ...(x.technologies ?? [])].map(s => s.toLowerCase()));
    const mine = terms(e);
    const scored = this.list(e.type, lang).filter(x => x.id !== e.id)
      .map(x => [x, [...terms(x)].filter(w => mine.has(w)).length * 2 + (x.category && x.category === e.category ? 1 : 0)])
      .filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([x]) => x);
    const chosen = new Map();
    for (const x of [...explicit, ...inverse]) chosen.set(x.id, x);
    for (const x of scored) if (chosen.size < max) chosen.set(x.id, x);
    return [...chosen.values()];
  }
}
