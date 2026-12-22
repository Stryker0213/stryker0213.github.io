// Pruebas en navegador (funcionamiento, responsive, accesibilidad y CSP) sobre un sitio de prueba temporal y sobre el real.
// Opcional: requiere Playwright (npm i --no-save playwright && npx playwright install chromium).
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { build } from "../src/build.mjs";
import { fullSite } from "./fixture.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const axe = readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const shots = process.env.SHOTS; // carpeta opcional para capturas
if (shots) mkdirSync(shots, { recursive: true });

const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".pdf": "application/pdf", ".xml": "application/xml" };
const serve = out => new Promise(ok => { const s = createServer((q, r) => {
  let f = path.join(out, decodeURIComponent(new URL(q.url, "http://x").pathname));
  if (existsSync(f) && statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { "Content-Type": MIME[path.extname(f)] ?? "application/octet-stream" }).end(readFileSync(f));
}).listen(0, "127.0.0.1", () => ok({ s, base: `http://127.0.0.1:${s.address().port}` })); });

const f = await fullSite();
const demo = await f.build(), real = await build({ out: path.join(f.root, "real") });
assert.equal(demo.errors.length, 0);
assert.equal(real.errors.length, 0);
const browser = await chromium.launch();
let failures = 0;
const check = async (name, fn) => { try { await fn(); console.log("✔ " + name); } catch (e) { failures++; console.log(`✖ ${name}\n  ${String(e.message).split("\n").slice(0, 6).join("\n  ")}`); } };

const REPOS = [{ name: "repo-demo", fork: false, stargazers_count: 2, pushed_at: "2026-01-01T00:00:00Z", html_url: "https://github.com/x/repo-demo", homepage: "javascript:alert(1)", description: "<b>x</b>", language: "Python" }, { name: "un-fork", fork: true, stargazers_count: 0, pushed_at: "2026-01-01T00:00:00Z", html_url: "https://github.com/x/f" }];
async function open(url, width, extra = {}) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, ...extra });
  await ctx.route("https://api.github.com/**", r => r.fulfill({ json: REPOS, headers: { "access-control-allow-origin": "*" } }));
  ctx.setDefaultTimeout(8000);
  const page = await ctx.newPage(), problems = [];
  page.on("console", m => { if (m.type() === "error") problems.push(m.text()); });
  page.on("pageerror", e => problems.push(e.message));
  await page.goto(url);
  await page.waitForLoadState("networkidle");
  return { page, problems, ctx };
}

await Promise.all([["demo", demo], ["real", real]].map(async ([name, r]) => {
  const { s, base } = await serve(r.out);
  const urls = [...new Set(r.pages.map(p => p.url)), "/404.html"];
  await Promise.all([320, 390, 768, 1024, 1440].map(width => check(`${name} ${width}px: ${urls.length} páginas sin desbordes, errores de consola, CSP ni fallos WCAG`, async () => {
    const bad = [];
    for (const u of urls) {
      const { page, problems, ctx } = await open(base + u, width);
      for (const p of problems) bad.push(`${u}: ${p}`);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      if (over > 0) bad.push(`${u}: desborde de ${over}px`);
      if (shots) await page.screenshot({ path: path.join(shots, `${name}-${width}${u.replace(/\W+/g, "_")}.png`), fullPage: true });
      if (width === 390 || width === 1440) {
        // page.evaluate no está sujeto a la CSP de la página
        await page.evaluate(axe);
        const v = await page.evaluate(() => axe.run(document, { runOnly: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] }));
        for (const x of v.violations) bad.push(`${u}: axe ${x.id} — ${x.nodes[0].target} (${x.nodes.length})`);
      }
      await ctx.close();
    }
    assert.deepEqual(bad, []);
  })));

  if (name === "real") {
    await check("direcciones anteriores: /post.html?slug=bienvenida y /blog.html", async () => {
      const a = await open(base + "/post.html?slug=bienvenida", 1200); await a.page.waitForURL("**/blog/bienvenida/");
      const b = await open(base + "/blog.html", 1200); await b.page.waitForURL("**/blog/");
      const c = await open(base + "/post.html?slug=//evil.test", 1200); await c.page.waitForURL("**/blog/");
    });
    await check("sin JavaScript se lee el artículo y se navega", async () => {
      const { page } = await open(base + "/blog/bienvenida/", 390, { javaScriptEnabled: false });
      assert.ok(await page.getByText("¿Qué vas a encontrar aquí?").isVisible());
      assert.ok(await page.locator("#nav-links a", { hasText: "Certificaciones" }).isVisible());
    });
  } else {
    await check("repositorios de GitHub: carga, oculta forks y no acepta homepage javascript:", async () => {
      const { page } = await open(base + "/", 1200);
      assert.equal(await page.locator("#repos .card").count(), 1);
      assert.equal(await page.locator("#repos .card").getAttribute("href"), "https://github.com/x/repo-demo");
    });
    await check("buscador, filtros, orden y dirección compartible", async () => {
      const { page } = await open(base + "/projects/", 1200), titles = () => page.locator("[data-item]:visible h2").allTextContents();
      assert.deepEqual(await titles(), ["Otro proyecto", "Proyecto completo"]);
      await page.selectOption("[data-filter=sort]", "updated"); assert.equal((await titles())[0], "Proyecto completo");
      for (const [k, v, want] of [["category", "red-team", "Otro proyecto"], ["tech", "docker", "Proyecto completo"], ["status", "completed", "Proyecto completo"], ["level", "advanced", "Otro proyecto"]]) {
        await page.selectOption(`[data-filter=${k}]`, v); assert.deepEqual(await titles(), [want], k); await page.selectOption(`[data-filter=${k}]`, "");
      }
      await page.fill("[data-filter=q]", "PÝTHON"); assert.deepEqual(await titles(), ["Otro proyecto"]);
      assert.match(page.url(), /\?q=/); await page.reload(); assert.deepEqual(await titles(), ["Otro proyecto"]);
      await page.fill("[data-filter=q]", "zzz"); assert.ok(await page.locator("[data-empty]").isVisible());
      await page.click("[data-clear]"); assert.equal((await titles()).length, 2);
    });
    await check("menú móvil: abre, y Escape lo cierra devolviendo el foco", async () => {
      const { page } = await open(base + "/", 390), menu = page.locator("#nav-links");
      assert.ok(!await menu.isVisible()); await page.click(".nav-toggle"); assert.ok(await menu.isVisible());
      await page.keyboard.press("Escape"); assert.ok(!await menu.isVisible());
      assert.ok(await page.evaluate(() => document.activeElement.classList.contains("nav-toggle")));
    });
    await check("publicación: Mermaid, copiar, visor con zoom, PDF, progreso e índice", async () => {
      const { page, problems } = await open(base + "/projects/completo/", 1300, { permissions: ["clipboard-read", "clipboard-write"] });
      await page.locator("pre.mermaid svg").waitFor();
      await page.locator(".copy").first().click();
      assert.match(await page.evaluate(() => navigator.clipboard.readText()), /^def saluda/);
      await page.locator("a.zoom").first().click(); await page.locator("dialog.viewer img").waitFor();
      const w = () => page.locator("dialog.viewer img").evaluate(n => n.getBoundingClientRect().width), before = await w();
      await page.getByRole("button", { name: "Acercar", exact: true }).click(); assert.ok(await w() > before);
      if (shots) await page.screenshot({ path: path.join(shots, "visor.png") });
      await page.keyboard.press("Escape"); assert.ok(!await page.locator("dialog.viewer").isVisible());
      await page.getByRole("button", { name: "Ampliar diagrama" }).click(); assert.ok(await page.locator("dialog.viewer svg").isVisible());
      if (shots) await page.screenshot({ path: path.join(shots, "visor-diagrama.png") });
      await page.keyboard.press("Escape");
      assert.equal(await page.locator("details.pdf iframe").getAttribute("src"), null);
      await page.locator("details.pdf summary").click(); await page.locator("details.pdf iframe[src$='informe.pdf']").waitFor();
      await page.locator(".toc a", { hasText: "Hallazgos" }).click(); await page.waitForTimeout(900);
      assert.match(page.url(), /#hallazgos$/);
      assert.equal(await page.locator(".toc [aria-current]").textContent(), "Hallazgos");
      assert.notEqual(await page.locator(".progress span").evaluate(n => n.style.transform), "scaleX(0)");
      assert.deepEqual(problems.filter(p => !/X-Frame|plugin/i.test(p)), []);
    });
  }
  s.close();
}));
await browser.close();
f.clean();
console.log(failures ? `\n${failures} prueba(s) fallida(s)` : "\nTodo correcto");
process.exitCode = failures ? 1 : 0;
