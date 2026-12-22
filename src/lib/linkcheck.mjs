// Recorre el HTML generado: todo enlace, recurso y ancla interna debe existir.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { Parser } from "htmlparser2";

export function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}

function scan(file) {
  const refs = [], ids = new Set();
  const p = new Parser({
    onopentag(name, a) {
      if (a.id) ids.add(a.id);
      for (const k of ["href", "src", "data-src"]) if (a[k]) refs.push(a[k]);
      if (a.srcset) refs.push(...a.srcset.split(",").map(s => s.trim().split(/\s+/)[0]));
      if (name === "meta" && a.property === "og:image") refs.push(a.content);
    },
  });
  p.end(readFileSync(file, "utf8"));
  return { refs, ids };
}

export function checkLinks(out, siteUrl) {
  const pages = new Map(walk(out).filter(f => f.endsWith(".html")).map(f => [f, scan(f)]));
  const broken = [], external = new Set();
  for (const [file, { refs }] of pages) for (const ref of refs) {
    const page = "/" + path.relative(out, file).split(path.sep).join("/").replace(/index\.html$/, "");
    if (/^(data|mailto|tel):/i.test(ref)) continue;
    const url = new URL(ref, siteUrl + page);
    if (url.origin !== siteUrl) { external.add(url.href); continue; }
    let target = path.join(out, decodeURIComponent(url.pathname));
    if (existsSync(target) && statSync(target).isDirectory()) target = path.join(target, "index.html");
    if (!existsSync(target)) broken.push({ page, ref, why: "no existe o no está publicado" });
    else if (url.hash.length > 1 && pages.has(target) && !pages.get(target).ids.has(decodeURIComponent(url.hash.slice(1)))) broken.push({ page, ref, why: "el ancla no existe" });
  }
  return { broken, external: [...external].sort(), pages: pages.size };
}
