// Sitio de PRUEBA en una carpeta temporal. Nada de esto entra en content/ ni en dist/.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { build } from "../src/build.mjs";

export class Fixture {
  constructor() { this.root = mkdtempSync(path.join(tmpdir(), "sitio-")); this.write("content/pages/about.md", md({ title: "Sobre mí", summary: "x", editorial: "published" }, "Hola")); }
  write(file, data) { const f = path.join(this.root, file); mkdirSync(path.dirname(f), { recursive: true }); writeFileSync(f, data); return this; }
  build(opts) { return build({ root: this.root, ...opts }); }
  clean() { rmSync(this.root, { recursive: true, force: true }); }
}

export const md = (data, body = "") => `---\n${JSON.stringify(data)}\n---\n${body}\n`;
export const project = (over = {}) => ({ title: "Proyecto de prueba", summary: "Resumen de prueba", date: "2026-01-10", editorial: "published", category: "blue-team", level: "beginner", status: "completed", technologies: ["Docker"], ...over });
export const png = (w = 1600, h = 900) => sharp({ create: { width: w, height: h, channels: 3, background: "#0f766e" } }).withExif({ IFD0: { Artist: "SECRETO-EXIF" } }).png().toBuffer();
export async function pdf() { const d = await PDFDocument.create(); d.addPage([300, 200]); d.setAuthor("SECRETO-PDF"); d.setTitle("SECRETO-PDF"); return Buffer.from(await d.save({ useObjectStreams: false })); }

export const FULL_BODY = `
## Resumen ejecutivo

Texto con [ancla](#hallazgos), un [enlace externo](https://example.com) y \`código\`.

## Apartado vacío

<!-- pista de la plantilla -->

## Arquitectura

\`\`\`mermaid
flowchart LR
  A[Cliente] --> B[Firewall] --> C[SIEM]
\`\`\`

## Implementación

### Detalle

\`\`\`python
def saluda(nombre):  # comentario
    return f"Hola {nombre}, esto es una línea deliberadamente larga para comprobar el desplazamiento horizontal"
\`\`\`

| Columna uno | Columna dos | Columna tres | Columna cuatro | Columna cinco |
|---|---|---|---|---|
| dato | dato | dato | dato | dato |

![Diagrama de prueba](captura.png "Pie de foto")

## Hallazgos

${"Párrafo de relleno de la prueba. ".repeat(120)}

`;
const HOSTILE = `<script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">mal</a>\n`;

/** Un ejemplar de cada tipo, con todos los campos, para pruebas de navegador. */
export async function fullSite({ hostile = false } = {}) {
  const f = new Fixture(), c = "content";
  f.write("public/assets/projects/completo/captura.png", await png()).write("public/assets/projects/completo/informe.pdf", await pdf());
  f.write(`${c}/projects/completo.md`, md(project({ title: "Proyecto completo", updated: "2026-03-01", featured: true, cover: "captura.png", coverAlt: "Portada", tags: ["siem"], github: "https://github.com/x/y", pdf: "informe.pdf", demo: "https://example.com", related: ["labs/lab"],
    gallery: [{ src: "captura.png", alt: "Galería 1", caption: "Uno" }, { src: "captura.png", alt: "Galería 2" }], downloads: [{ title: "Informe", file: "informe.pdf", description: "PDF" }], changelog: [{ date: "2026-03-01", text: "Cambio" }],
    frameworks: { mitre: [{ id: "T1059.001", name: "PowerShell" }], cve: [{ id: "CVE-2021-44228" }], cvss: [{ version: "3.1", score: 10, vector: "CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:C/C:H/I:H/A:H", source: "NVD" }] } }), FULL_BODY + (hostile ? HOSTILE : "")));
  f.write(`${c}/projects/otro.md`, md(project({ title: "Otro proyecto", date: "2026-02-01", category: "red-team", level: "advanced", status: "in-development", technologies: ["Python"] }), "## Uno\n\nHola"));
  f.write(`${c}/projects/otro.en.md`, md(project({ title: "Another project", date: "2026-02-01", category: "red-team", level: "advanced", status: "in-development", technologies: ["Python"] }), "## One\n\nHello"));
  f.write(`${c}/labs/lab.md`, md({ title: "Laboratorio", summary: "Lab", date: "2026-01-01", editorial: "published", machines: [{ name: "SIEM", os: "Ubuntu" }], services: [{ name: "DNS", description: "Interno" }], components: [{ name: "Firewall" }], tools: ["Wireshark"] }, "## Objetivos\n\nPracticar."));
  f.write(`${c}/research/caso.md`, md({ title: "Caso", summary: "Caso", date: "2026-01-02", editorial: "published", category: "incident-response", kind: "case-study", tags: ["dfir"], timeline: [{ date: "09:30", event: "Alerta" }] }, "## Contexto\n\nTexto.\n\n[[timeline]]\n\n## Impacto\n\nTexto."));
  f.write(`${c}/tools/util.md`, md({ title: "Utilidad", summary: "Herramienta", date: "2026-01-03", editorial: "published", status: "testing", language: "Python", version: "1.0.0", license: "MIT", features: ["Hace algo"], compatibility: ["Linux"], dependencies: ["Python 3.12"], changelog: [{ date: "2026-01-03", version: "1.0.0", text: "Primera" }] }, "## Instalación\n\n```bash\npip install x\n```"));
  f.write(`${c}/blog/uno.md`, md({ title: "Artículo uno", summary: "Redes", date: "2026-01-04", editorial: "published", category: "networking", tags: ["tcp", "redes"] }, "Hola"));
  f.write(`${c}/blog/dos.md`, md({ title: "Artículo dos", summary: "Más redes", date: "2026-01-05", editorial: "published", category: "linux", tags: ["redes"] }, "Hola"));
  f.write(`${c}/certifications/a.md`, md({ title: "Cert obtenida", kind: "certification", issuer: "Emisor", issued: "2025-01-01", expires: "2025-06-01", editorial: "published", verifyUrl: "https://example.com", skills: ["Redes"] }));
  f.write(`${c}/certifications/b.md`, md({ title: "Curso", kind: "course", issuer: "Emisor", issued: "2025-01-01", editorial: "published" }));
  f.write(`${c}/certifications/c.md`, md({ title: "Futura", kind: "in-preparation", issuer: "Emisor", editorial: "published" }));
  return f;
}
