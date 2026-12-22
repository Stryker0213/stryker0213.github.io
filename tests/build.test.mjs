import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { parseFile } from "../src/lib/content.mjs";
import { walk } from "../src/lib/linkcheck.mjs";
import { validate } from "../src/lib/schema.mjs";
import { scanSensitive, svgIsActive } from "../src/lib/security.mjs";
import { Fixture, fullSite, md, pdf, png, project } from "./fixture.mjs";

const read = (r, f) => readFileSync(path.join(r.out, f), "utf8");
const msgs = r => r.errors.map(e => e.msg).join("\n");
async function withFixture(fn) { const f = new Fixture(); try { await fn(f); } finally { f.clean(); } }

test("borradores y contenido en revisión no dejan rastro en producción", () => withFixture(async f => {
  for (const s of ["draft", "review"]) f.write(`content/projects/oculto-${s}.md`, md(project({ title: `CENTINELA-${s}`, editorial: s, cover: "foto.png" }), "CENTINELA")).write(`public/assets/projects/oculto-${s}/foto.png`, await png());
  f.write("drafts/blog/privado.md", md({ title: "CENTINELA-privado", editorial: "draft" }));
  f.write("content/projects/visible.md", md(project({ related: ["projects/oculto-draft"] }), "Hola"));
  const r = await f.build();
  assert.equal(msgs(r), "");
  for (const file of walk(r.out)) {
    assert.doesNotMatch(file.slice(r.out.length), /oculto|privado/);
    assert.ok(!readFileSync(file).includes("CENTINELA") && !readFileSync(file).includes("oculto-"), file);
  }
  const p = await f.build({ preview: true });
  assert.ok(existsSync(path.join(p.out, "projects/oculto-draft/index.html")) && existsSync(path.join(p.out, "blog/privado/index.html")));
}));

test("un enlace a un borrador o a un ancla inexistente detiene la compilación", () => withFixture(async f => {
  f.write("content/projects/oculto.md", md(project({ editorial: "draft" })));
  f.write("content/projects/a.md", md(project(), "[x](/projects/oculto/) [y](#nada)"));
  const r = await f.build();
  assert.match(msgs(r), /\/projects\/oculto\/: no existe/);
  assert.match(msgs(r), /#nada: el ancla no existe/);
}));

test("archivado: conserva su dirección, pero sale de listados, sitemap y RSS", () => withFixture(async f => {
  f.write("content/projects/viejo.md", md(project({ title: "Proyecto viejo", editorial: "archived" }), "Hola"));
  const r = await f.build();
  assert.equal(msgs(r), "");
  assert.match(read(r, "projects/viejo/index.html"), /content="noindex"[\s\S]*Contenido archivado/);
  for (const x of ["index.html", "projects/index.html", "sitemap.xml"]) assert.doesNotMatch(read(r, x), /viejo/);
}));

test("el estado editorial es independiente del estado del proyecto", () => withFixture(async f => {
  f.write("content/projects/a.md", md(project({ status: "archived" }), "Hola"));
  assert.match(read(await f.build(), "projects/index.html"), /Proyecto de prueba/);
}));

test("XSS: el HTML peligroso del contenido y los metadatos queda neutralizado", async () => {
  const f = await fullSite({ hostile: true });
  try {
    f.write("content/blog/xss.md", md({ title: `</script><script>alert(1)</script>`, summary: `"><img src=x onerror=alert(1)>`, date: "2026-01-01", editorial: "published", category: "ai" }, "Hola"));
    const r = await f.build();
    assert.match(msgs(r), /enlace roto x:/, "una imagen en HTML crudo detiene la compilación");
    const page = read(r, "projects/completo/index.html");
    for (const bad of ["alert(1)</script>", "onerror", "javascript:"]) assert.ok(!page.includes(bad), bad);
    for (const x of ["blog/xss/index.html", "blog/index.html", "feed.xml"]) { assert.ok(!read(r, x).includes("<script>alert"), x); assert.ok(!read(r, x).includes("<img src=x"), x); }
  } finally { f.clean(); }
});

test("página completa: apartados vacíos fuera, índice, marcos, metadatos y RSS", async () => {
  const f = await fullSite();
  try {
    const r = await f.build();
    assert.equal(msgs(r), "");
    const page = read(r, "projects/completo/index.html");
    assert.doesNotMatch(page, /Apartado vacío|pista de la plantilla/);
    for (const s of ["#hallazgos", "attack.mitre.org/techniques/T1059/001/", "hljs-keyword", 'class="mermaid"', "TechArticle", "/og/projects-completo-es.png", "/labs/lab/"]) assert.ok(page.includes(s), s);
    assert.match(read(r, "research/caso/index.html"), /Contexto<\/h2>[\s\S]*Cronología<\/h2>[\s\S]*Impacto<\/h2>/);
    assert.match(read(r, "labs/lab/index.html"), /Proyecto completo/, "el laboratorio enlaza al proyecto que lo cita");
    assert.match(read(r, "feed.xml"), /Proyecto completo/);
    // Traducción existente: alternates. Inexistente: se ofrece el original, identificado.
    assert.match(read(r, "projects/otro/index.html"), /hreflang="en" href="https:\/\/strykersegurity.info\/en\/projects\/otro\/"/);
    assert.match(read(r, "en/projects/index.html"), /Another project[\s\S]*Spanish only/);
    assert.ok(!existsSync(path.join(r.out, "en/projects/completo")));
    // Indicadores: 1 completado, y la certificación vencida no cuenta.
    assert.match(read(r, "index.html"), /<strong>1<\/strong> proyecto completado/);
    assert.doesNotMatch(read(r, "index.html"), /certificación obtenida</);
  } finally { f.clean(); }
});

test("los recursos publicados pierden sus metadatos", async () => {
  const f = await fullSite();
  try {
    assert.ok((await png()).includes("SECRETO-EXIF") && (await pdf()).toString("latin1").length > 0);
    const r = await f.build();
    for (const file of walk(path.join(r.out, "assets"))) assert.ok(!readFileSync(file).includes("SECRETO"), file);
    const { PDFDocument } = await import("pdf-lib");
    const out = await PDFDocument.load(readFileSync(path.join(r.out, "assets/projects/completo/informe.pdf")), { updateMetadata: false });
    assert.equal(out.getAuthor(), undefined);
    assert.equal(out.getPageCount(), 1);
  } finally { f.clean(); }
});

test("rutas que salen de public/assets y tipos no permitidos se rechazan", () => withFixture(async f => {
  f.write("secreto.pdf", await pdf()).write("public/assets/projects/a/x.html", "<p>");
  f.write("content/projects/a.md", md(project({ pdf: "/assets/../../secreto.pdf", downloads: [{ title: "x", file: "x.html" }] }), "Hola"));
  assert.match(msgs(await f.build()), /no existe el recurso[\s\S]*tipo de archivo no permitido/);
}));

test("validación de metadatos", () => {
  const bad = (type, data) => validate(type, data).map(i => i.msg).join("\n");
  assert.equal(bad("projects", project()), "");
  assert.match(bad("projects", project({ category: "hacking" })), /no es válido/);
  assert.match(bad("projects", project({ date: "2026-02-30" })), /fecha real/);
  assert.match(bad("projects", project({ gihtub: "x" })), /desconocido "gihtub"/);
  assert.match(bad("projects", project({ github: "javascript:alert(1)" })), /https/);
  assert.match(bad("projects", project({ frameworks: { cvss: [{ version: "3.1", score: 9 }] } })), /vector[\s\S]*source/);
  assert.match(bad("projects", project({ frameworks: { mitre: [{ id: "1059" }] } })), /formato/);
  assert.match(bad("certifications", { title: "x", kind: "in-preparation", issuer: "y", editorial: "published", issued: "2026-01-01" }), /no puede tener "issued"/);
  assert.match(bad("tools", { version: 1.0 }), /comillas/);
});

test("detección de información sensible sin falsos positivos habituales", () => {
  for (const s of ["-----BEGIN OPENSSH PRIVATE KEY-----", "AKIA" + "A".repeat(16), "ghp_" + "a1".repeat(18), "password: Hunter2secreto", "https://admin:Clave123@host.local", "ip 8.8.4.4"]) assert.equal(scanSensitive(s).length, 1, s);
  for (const s of ["La clave: comprender el problema", "password = getpass.getpass()", "192.168.1.10 10.0.0.1 203.0.113.7 172.16.0.1", "password: <TU_CLAVE_1234>", "token: $TOKEN_123456"]) assert.deepEqual(scanSensitive(s), [], s);
  assert.deepEqual(scanSensitive("8.8.4.4", ["8.8.4.4"]), []);
  assert.ok(svgIsActive('<svg onload="x()"/>') && svgIsActive('<svg><image href="https://x.test/a.png"/></svg>') && !svgIsActive('<svg><use href="#a"/></svg>'));
});

test("las plantillas son YAML válido, también al activar los campos opcionales", () => {
  const dir = fileURLToPath(new URL("../templates/", import.meta.url));
  for (const name of readdirSync(dir)) {
    const type = name.replace(".md", ""), text = readFileSync(dir + name, "utf8").replace("{{date}}", "2026-01-01");
    const active = text.replace(/^# ?(?=(?:  )?[a-zA-Z0-9]+:( |$))/gm, "");
    for (const t of [text, active]) {
      const { data, error } = parseFile(t);
      assert.equal(error, undefined, name);
      assert.deepEqual(validate(type, data).filter(i => i.kind === "invalid" && !(type === "certifications")), [], name);
    }
  }
});

test("el sitio real compila y conserva las direcciones anteriores", async () => {
  const { build } = await import("../src/build.mjs");
  const { mkdtempSync, rmSync } = await import("node:fs");
  const out = mkdtempSync(path.join((await import("node:os")).tmpdir(), "real-"));
  try {
    const r = await build({ out });
    assert.equal(msgs(r), "");
    for (const x of ["index.html", "blog.html", "post.html", "blog/bienvenida/index.html", "CNAME", "404.html", "robots.txt", "sitemap.xml"]) assert.ok(existsSync(path.join(out, x)), x);
    assert.match(read(r, "index.html"), /id="proyectos"[\s\S]*id="repos"[\s\S]*id="blog"[\s\S]*id="contacto"/);
  } finally { rmSync(out, { recursive: true, force: true }); }
});
