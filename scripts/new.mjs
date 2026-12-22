// Crea un borrador privado a partir de una plantilla. No se sube a GitHub hasta usar "promote".
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { ROOT, fail, readArgs } from "./paths.mjs";

const { type, slug, en } = readArgs("npm run new -- <tipo> <slug> [--en]");
const name = `${slug}${en ? ".en" : ""}.md`;
for (const dir of ["drafts", "content"]) if (existsSync(path.join(ROOT, dir, type, name))) fail(`ya existe ${dir}/${type}/${name}`);

const file = path.join(ROOT, "drafts", type, name), assets = path.join(ROOT, "drafts/assets", type, slug);
mkdirSync(path.dirname(file), { recursive: true });
mkdirSync(assets, { recursive: true });
writeFileSync(file, readFileSync(path.join(ROOT, "templates", `${type}.md`), "utf8").replaceAll("{{date}}", new Date().toISOString().slice(0, 10)));
console.log(`✔ Borrador:  drafts/${type}/${name}\n  Recursos:  drafts/assets/${type}/${slug}/\n\nVista previa: npm run dev\nPublicar:     npm run promote -- ${type} ${slug}${en ? " --en" : ""}`);
