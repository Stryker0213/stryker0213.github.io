import path from "node:path";
import { fileURLToPath } from "node:url";
import { SCHEMAS } from "../src/lib/schema.mjs";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const TYPES = Object.keys(SCHEMAS).filter(t => t !== "pages");

export function fail(msg) { console.error("✖ " + msg); process.exit(1); }

export function readArgs(usage) {
  const args = process.argv.slice(2), en = args.includes("--en");
  const [type, slug] = args.filter(a => !a.startsWith("--"));
  if (!TYPES.includes(type) || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug ?? ""))
    fail(`Uso: ${usage}\n  tipo: ${TYPES.join(" | ")}\n  slug: minúsculas, números y guiones, ej. analisis-de-phishing`);
  return { type, slug, en };
}
