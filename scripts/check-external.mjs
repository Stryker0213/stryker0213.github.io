// Comprueba por red los enlaces externos del sitio ya compilado. Es manual: los sitios ajenos fallan por motivos que no dependen de ti.
import { existsSync } from "node:fs";
import path from "node:path";
import site from "../site.config.mjs";
import { checkLinks } from "../src/lib/linkcheck.mjs";
import { ROOT, fail } from "./paths.mjs";

const out = path.join(ROOT, "dist");
if (!existsSync(out)) fail("no existe dist/: ejecuta antes npm run build");
let bad = 0;
for (const url of checkLinks(out, site.url).external) {
  let result;
  try { result = (await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(15000) })).status; } catch (e) { result = e.cause?.code ?? e.name; }
  const ok = result >= 200 && result < 400;
  if (!ok) bad++;
  console.log(`${ok ? "✔" : "✖"} ${result}  ${url}`);
}
if (bad) { console.log(`\n${bad} enlace(s) por revisar. 403 y 429 suelen ser bloqueos a robots: compruébalos en el navegador.`); process.exitCode = 1; }
