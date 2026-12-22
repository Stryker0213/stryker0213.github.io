// Recursos de las publicaciones. Solo se publica un archivo si una página visible lo usa,
// así los adjuntos de borradores nunca llegan a producción.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { PDFDocument, PDFDict, PDFName, PDFRef } from "pdf-lib";
import { scanSensitive, svgIsActive } from "./security.mjs";

const RASTER = new Set([".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif"]);
const TEXT = new Set([".txt", ".md", ".csv", ".json", ".yml", ".yaml", ".py", ".sh", ".ps1", ".rules", ".yar", ".conf"]);
const BINARY = new Set([".zip"]);
const MAX_WIDTH = 2000, SMALL_WIDTH = 800, MAX_MB = 25;

export class Assets {
  constructor({ roots, out, report }) { Object.assign(this, { roots, out, report, cache: new Map(), used: new Set() }); }

  /** "diagrama.png" → carpeta propia de la publicación; "/assets/tipo/slug/x.png" → ruta completa. */
  toUrl(ref, entry) {
    const clean = ref.split(/[?#]/)[0];
    let decoded; try { decoded = decodeURIComponent(clean); } catch { decoded = clean; }
    return path.posix.normalize(decoded.startsWith("/") ? decoded : `/assets/${entry.type}/${entry.slug}/${decoded}`);
  }

  source(url) {
    if (!url.startsWith("/assets/")) return null;
    for (const r of this.roots) {
      const file = path.join(r.assets, url.slice("/assets/".length));
      if (file.startsWith(r.assets + path.sep) && existsSync(file) && statSync(file).isFile()) return file;
    }
    return null;
  }

  /** Procesa un recurso una sola vez. Devuelve { url, width, height, srcset, kind } o null si no se puede usar. */
  use(ref, entry) {
    const url = this.toUrl(ref, entry);
    const key = url;
    if (!this.cache.has(key)) this.cache.set(key, this.#process(url, entry).catch(e => { this.report("error", entry.file, `no se pudo procesar ${url}: ${e.message}`); return null; }));
    return this.cache.get(key);
  }

  #write(url, data) {
    const dest = path.join(this.out, url);
    mkdirSync(path.dirname(dest), { recursive: true });
    writeFileSync(dest, data);
  }

  async #process(url, entry) {
    const src = this.source(url);
    if (!src) { this.report("error", entry.file, `no existe el recurso ${url} (debe estar en public${url})`); return null; }
    this.used.add(src);
    const ext = path.extname(src).toLowerCase(), buf = readFileSync(src);
    if (buf.length > MAX_MB * 1024 * 1024) throw new Error(`supera ${MAX_MB} MB`);

    if (RASTER.has(ext)) {
      // sharp descarta EXIF, GPS, XMP e IPTC al recodificar.
      const base = url.slice(0, -ext.length) + "-" + createHash("sha256").update(buf).digest("hex").slice(0, 8);
      const render = w => sharp(buf, { animated: ext === ".gif" }).autoOrient().resize({ width: w, withoutEnlargement: true })
        .webp({ quality: 84 }).toBuffer({ resolveWithObject: true });
      const full = await render(MAX_WIDTH);
      const { width } = full.info, height = full.info.pageHeight ?? full.info.height;
      this.#write(`${base}.webp`, full.data);
      let srcset;
      if (width > SMALL_WIDTH) {
        this.#write(`${base}-${SMALL_WIDTH}.webp`, (await render(SMALL_WIDTH)).data);
        srcset = `${encodeURI(base)}-${SMALL_WIDTH}.webp ${SMALL_WIDTH}w, ${encodeURI(base)}.webp ${width}w`;
      }
      return { kind: "image", url: `${encodeURI(base)}.webp`, width, height, srcset, src };
    }
    if (ext === ".svg") {
      const svg = buf.toString("utf8");
      if (svgIsActive(svg)) throw new Error("el SVG contiene scripts, eventos o recursos externos");
      this.#sensitive(svg, url, entry);
      const { width, height } = await sharp(buf).metadata();
      this.#write(url, svg.replace(/<!--[\s\S]*?-->/g, "").replace(/<metadata[\s\S]*?<\/metadata>/gi, ""));
      return { kind: "image", url: encodeURI(url), width, height, src };
    }
    if (ext === ".pdf") {
      this.#write(url, await stripPdf(buf));
      return { kind: "pdf", url: encodeURI(url) };
    }
    if (TEXT.has(ext)) this.#sensitive(buf.toString("utf8"), url, entry);
    else if (BINARY.has(ext)) this.report("warn", entry.file, `${url}: el contenido de un .zip no se puede revisar automáticamente; compruébalo a mano`);
    else throw new Error(`tipo de archivo no permitido (${ext || "sin extensión"})`);
    this.#write(url, buf);
    return { kind: "file", url: encodeURI(url) };
  }

  #sensitive(text, url, entry) {
    for (const s of scanSensitive(text, entry.allowPublicIPs)) this.report("error", entry.file, `${url}: información sensible — ${s}`);
  }
}

/** Elimina autor, programa, fechas y XMP. No altera el contenido visible. */
export async function stripPdf(buf) {
  const pdf = await PDFDocument.load(buf, { updateMetadata: false });
  const { context } = pdf;
  if (context.trailerInfo.Info instanceof PDFRef) context.delete(context.trailerInfo.Info);
  context.trailerInfo.Info = undefined;
  for (const [ref, obj] of context.enumerateIndirectObjects()) {
    const dict = obj instanceof PDFDict ? obj : obj.dict;
    if (!(dict instanceof PDFDict)) continue;
    if (dict.get(PDFName.of("Type")) === PDFName.of("Metadata")) context.delete(ref);
    else dict.delete(PDFName.of("Metadata"));
  }
  return pdf.save({ updateFieldAppearances: false });
}
