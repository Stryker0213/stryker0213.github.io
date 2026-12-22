// Servidor local. "npm run dev": vista previa con borradores y recompilación. "npm run serve": dist/ tal como se publica.
import { spawnSync } from "node:child_process";
import { createReadStream, existsSync, statSync, watch } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { ROOT, fail } from "./paths.mjs";

const dist = process.argv.includes("--dist"), out = path.join(ROOT, dist ? "dist" : ".preview"), port = Number(process.env.PORT ?? 8080);
const build = () => spawnSync(process.execPath, [path.join(ROOT, "src/build.mjs"), "--preview"], { stdio: "inherit" });
const MIME = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".pdf": "application/pdf" };

if (dist) { if (!existsSync(out)) fail("no existe dist/: ejecuta antes npm run build"); }
else {
  build();
  let timer;
  for (const dir of ["content", "drafts", "public", "src", "templates"]) if (existsSync(path.join(ROOT, dir)))
    watch(path.join(ROOT, dir), { recursive: true }, () => { clearTimeout(timer); timer = setTimeout(build, 200); });
}

createServer((req, res) => {
  let file;
  try { file = path.join(out, decodeURIComponent(new URL(req.url, "http://localhost").pathname)); } catch { res.writeHead(400).end(); return; }
  if (file !== out && !file.startsWith(out + path.sep)) { res.writeHead(403).end(); return; }
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!new URL(req.url, "http://localhost").pathname.endsWith("/")) { res.writeHead(301, { Location: "/" + path.relative(out, file) + "/" }).end(); return; }
    file = path.join(file, "index.html");
  }
  const found = existsSync(file);
  if (!found) file = path.join(out, "404.html");
  if (!existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(found ? 200 : 404, { "Content-Type": MIME[path.extname(file)] ?? "application/octet-stream", "Cache-Control": "no-store" });
  createReadStream(file).pipe(res);
}).listen(port, "127.0.0.1", () => console.log(`→ http://localhost:${port}`));
