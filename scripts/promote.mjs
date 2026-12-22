// Mueve un borrador privado a content/ y lo marca como publicado. Si algo no valida, no toca nada.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { stripPdf } from "../src/lib/assets.mjs";
import { parseFile } from "../src/lib/content.mjs";
import { validate } from "../src/lib/schema.mjs";
import { scanSensitive } from "../src/lib/security.mjs";
import { ROOT, fail, readArgs } from "./paths.mjs";

const { type, slug, en } = readArgs("npm run promote -- <tipo> <slug> [--en]");
const name = `${slug}${en ? ".en" : ""}.md`;
const from = path.join(ROOT, "drafts", type, name), to = path.join(ROOT, "content", type, name);
if (!existsSync(from)) fail(`no existe drafts/${type}/${name}`);
if (existsSync(to)) fail(`ya existe content/${type}/${name}; edítalo directamente o bórralo primero`);

const text = readFileSync(from, "utf8").replace(/^editorial:\s*\S+/m, "editorial: published");
const { data, body, error } = parseFile(text);
const problems = error ? [error] : [
  ...validate(type, data).map(i => i.msg),
  ...(/^\s*TODO\b/m.test(body) ? ["el texto todavía contiene TODO"] : []),
  ...scanSensitive(text, data.allowPublicIPs).map(s => "información sensible — " + s),
];
if (data.editorial !== "published") problems.push(`falta la línea "editorial:"`);
if (problems.length) fail(`${name} no está listo:\n  - ${problems.join("\n  - ")}`);

const srcAssets = path.join(ROOT, "drafts/assets", type, slug), dstAssets = path.join(ROOT, "public/assets", type, slug);
const found = existsSync(srcAssets) ? readdirSync(srcAssets, { withFileTypes: true }).filter(f => !f.name.startsWith(".")) : [];
if (found.some(f => !f.isFile())) fail(`drafts/assets/${type}/${slug}/ no admite subcarpetas`);
const files = found.map(f => f.name);
const clash = files.filter(f => existsSync(path.join(dstAssets, f)));
if (clash.length) fail(`ya existen en public/assets/${type}/${slug}/: ${clash.join(", ")}`);

// El repositorio es público: también los originales se guardan sin EXIF, GPS ni autor.
async function clean(file) {
  const buf = readFileSync(file), ext = path.extname(file).toLowerCase();
  if (ext === ".pdf") return stripPdf(buf);
  if (/^\.(png|jpe?g|webp|avif)$/.test(ext)) return sharp(buf).autoOrient().toFormat(ext === ".jpg" ? "jpeg" : ext.slice(1), ext === ".png" ? {} : { quality: 95 }).toBuffer();
  return buf;
}
const cleaned = [];
for (const f of files) try { cleaned.push([f, await clean(path.join(srcAssets, f))]); } catch (e) { fail(`no se pudo limpiar ${f}: ${e.message}`); }

mkdirSync(path.dirname(to), { recursive: true });
writeFileSync(from, text);
renameSync(from, to);
if (files.length) mkdirSync(dstAssets, { recursive: true });
for (const [f, data] of cleaned) writeFileSync(path.join(dstAssets, f), data);
rmSync(srcAssets, { recursive: true, force: true });
console.log(`✔ content/${type}/${name}${files.length ? `\n✔ public/assets/${type}/${slug}/ (${files.length} archivo(s))` : ""}

Los metadatos (EXIF, GPS, autor) se eliminaron. Lo que se VE en las capturas revísalo tú.
Comprueba con: npm run build`);
