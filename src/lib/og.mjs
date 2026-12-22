// Imágenes 1200×630 para LinkedIn y otras redes, generadas con la identidad del sitio.
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { esc } from "./html.mjs";

// Las tipografías del sitio no están instaladas en el sistema: se le indican a fontconfig.
const fonts = p => fileURLToPath(new URL(`../../node_modules/@fontsource-variable/${p}/files`, import.meta.url));
const conf = mkdtempSync(path.join(tmpdir(), "og-fonts-"));
writeFileSync(path.join(conf, "fonts.conf"), `<?xml version="1.0"?><fontconfig><dir>${fonts("inter")}</dir><dir>${fonts("jetbrains-mono")}</dir><dir>/usr/share/fonts</dir><cachedir>${conf}</cachedir></fontconfig>`);
process.env.FONTCONFIG_FILE = path.join(conf, "fonts.conf");

function wrap(text, width, max) {
  const lines = [""];
  for (const w of text.split(/\s+/)) {
    const cur = lines.at(-1);
    if (cur && (cur + " " + w).length > width) lines.push(w); else lines[lines.length - 1] = cur ? cur + " " + w : w;
  }
  if (lines.length > max) { lines.length = max; lines[max - 1] = lines[max - 1].slice(0, width - 1) + "…"; }
  return lines;
}

export async function ogImage({ out, url, eyebrow, title, author }) {
  const lines = wrap(title, 32, 4);
  const y0 = 330 - (lines.length - 1) * 37;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<rect width="1200" height="630" fill="#fafaf9"/><rect width="12" height="630" fill="#0f766e"/>
<text x="88" y="112" font-family="JetBrains Mono Variable, JetBrains Mono, DejaVu Sans Mono, monospace" font-weight="600" font-size="28" fill="#1c1917">stryker<tspan fill="#0f766e">@</tspan>segurity:~$</text>
<text x="88" y="${y0 - 82}" font-family="JetBrains Mono Variable, JetBrains Mono, DejaVu Sans Mono, monospace" font-size="24" letter-spacing="2" fill="#0f766e">${esc(eyebrow.toUpperCase())}</text>
${lines.map((l, i) => `<text x="88" y="${y0 + i * 74}" font-family="Inter Variable, Inter, DejaVu Sans, sans-serif" font-weight="700" font-size="58" fill="#1c1917">${esc(l)}</text>`).join("\n")}
<text x="88" y="566" font-family="Inter Variable, Inter, DejaVu Sans, sans-serif" font-size="26" fill="#6b645f">${esc(author)}</text></svg>`;
  await save(out, url, sharp(Buffer.from(svg)).png({ palette: true }));
  return url;
}

export async function ogFromCover({ out, url, file }) {
  await save(out, url, sharp(file).autoOrient().resize(1200, 630, { fit: "cover" }).flatten({ background: "#ffffff" }).png());
  return url;
}

async function save(out, url, img) {
  const dest = path.join(out, url);
  mkdirSync(path.dirname(dest), { recursive: true });
  writeFileSync(dest, await img.toBuffer());
}
