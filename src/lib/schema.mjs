// Metadatos (Frontmatter) admitidos por cada tipo de publicación, y su validación.
import { LABELS } from "./i18n.mjs";

const str = { type: "string" }, date = { type: "date" }, url = { type: "url" }, asset = { type: "asset" }, strings = { type: "strings" };
const req = f => ({ ...f, required: true });
const oneOf = group => ({ type: "enum", values: Object.keys(LABELS[group]) });
const list = fields => ({ type: "objects", fields });
const pattern = (re, hint) => ({ type: "string", re, hint });

const ref = id => list({ id: req(id), name: str, note: str, url });
const frameworks = {
  type: "object", fields: {
    mitre: ref(pattern(/^(TA\d{4}|T\d{4}(\.\d{3})?|M\d{4}|[GS]\d{4})$/, "T1059, T1059.001, TA0001…")),
    nistCsf: ref(pattern(/^(GV|ID|PR|DE|RS|RC)(\.[A-Z]{2}(-\d{1,2})?)?$/, "DE, DE.CM o DE.CM-01")),
    owasp: ref(str), cis: ref(str), iso27001: ref(str),
    cve: ref(pattern(/^CVE-\d{4}-\d{4,}$/, "CVE-2024-12345")),
    cwe: ref(pattern(/^CWE-\d+$/, "CWE-79")),
    // Puntuación, vector y fuente son obligatorios: no se muestra una CVSS sin respaldo.
    cvss: list({
      version: req({ type: "enum", values: ["2.0", "3.0", "3.1", "4.0"] }), score: req({ type: "number", min: 0, max: 10 }),
      vector: req(str), source: req(str), url, cve: str,
    }),
  },
};
const change = list({ date: req(date), text: req(str), version: str });
const gallery = list({ src: req(asset), alt: req(str), caption: str });
const downloads = list({ title: req(str), file: req(asset), description: str });

const common = {
  title: req(str), summary: req(str), date: req(date), updated: date,
  editorial: req({ type: "enum", values: Object.keys(LABELS.editorial) }),
  tags: strings, cover: asset, coverAlt: str, author: str, related: { type: "refs" },
  gallery, downloads, changelog: change, allowPublicIPs: strings,
};
const links = { github: url, demo: url, docs: url };

export const SCHEMAS = {
  projects: {
    ...common, ...links, featured: { type: "boolean" }, pdf: asset, frameworks,
    category: req(oneOf("securityCategory")), level: req(oneOf("level")), status: req(oneOf("status")), technologies: strings,
  },
  labs: {
    ...common, ...links, status: oneOf("status"),
    machines: list({ name: req(str), os: str, role: str, resources: str }),
    services: list({ name: req(str), description: str }), components: list({ name: req(str), description: str }), tools: strings,
  },
  research: {
    ...common, ...links, frameworks, category: req(oneOf("securityCategory")), kind: req(oneOf("researchKind")),
    timeline: list({ date: req(str), event: req(str) }),
  },
  tools: {
    ...common, ...links, status: req(oneOf("status")), language: req(str), version: str, license: str, category: oneOf("securityCategory"),
    compatibility: strings, dependencies: strings, features: strings,
  },
  blog: { ...common, category: req(oneOf("blogCategory")) },
  certifications: {
    title: req(str), kind: req(oneOf("certKind")), issuer: req(str), editorial: common.editorial, summary: str,
    issued: date, expires: date, credentialId: str, verifyUrl: url, badge: asset, skills: strings,
  },
  pages: { title: req(str), summary: req(str), editorial: common.editorial, updated: date },
};
export const TYPES = Object.keys(SCHEMAS);

const isDate = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);
const isPlaceholder = v => typeof v === "string" && /^\s*TODO\b/.test(v);

/**
 * Devuelve [{ kind, msg }]. kind "incomplete" = falta algo (tolerable en un borrador); "invalid" = dato erróneo.
 */
export function validate(type, data) {
  const issues = [];
  const add = (kind, msg) => issues.push({ kind, msg });

  function field(path, spec, v) {
    if (v === undefined || v === null || v === "") {
      if (spec.required) add("incomplete", `falta el campo obligatorio "${path}"`);
      return;
    }
    if (isPlaceholder(v)) return add("incomplete", `"${path}" todavía contiene el texto TODO de la plantilla`);
    const text = () => {
      if (typeof v === "string") return true;
      add("invalid", `"${path}" debe ser texto; si es un número o una versión, escríbelo entre comillas`);
      return false;
    };
    switch (spec.type) {
      case "string":
        if (text() && spec.re && !spec.re.test(v)) add("invalid", `"${path}": "${v}" no tiene el formato esperado (${spec.hint})`);
        break;
      case "date": if (!isDate(v)) add("invalid", `"${path}" debe ser una fecha real AAAA-MM-DD`); break;
      case "boolean": if (typeof v !== "boolean") add("invalid", `"${path}" debe ser true o false`); break;
      case "number": if (typeof v !== "number" || v < spec.min || v > spec.max) add("invalid", `"${path}" debe ser un número entre ${spec.min} y ${spec.max}`); break;
      case "enum": if (!spec.values.includes(v)) add("invalid", `"${path}": "${v}" no es válido. Opciones: ${spec.values.join(", ")}`); break;
      case "url": {
        let ok = false;
        try { const u = new URL(v); ok = u.protocol === "https:" && !u.username && !u.password; } catch { /* no es URL */ }
        if (!ok) add("invalid", `"${path}" debe ser una URL https:// completa y sin credenciales`);
        break;
      }
      case "asset": text(); break;
      case "strings":
      case "refs":
        if (!Array.isArray(v) || v.some(x => typeof x !== "string")) add("invalid", `"${path}" debe ser una lista de textos`);
        else if (v.some(isPlaceholder)) add("incomplete", `"${path}" todavía contiene TODO`);
        else if (spec.type === "refs") for (const x of v) if (!/^[a-z]+\/[a-z0-9-]+$/.test(x)) add("invalid", `"${path}": "${x}" debe tener la forma tipo/slug, ej. projects/mi-proyecto`);
        break;
      case "objects":
        if (!Array.isArray(v)) add("invalid", `"${path}" debe ser una lista`);
        else v.forEach((x, i) => object(`${path}[${i + 1}]`, spec.fields, x));
        break;
      case "object": object(path, spec.fields, v); break;
    }
  }
  function object(path, fields, v) {
    if (typeof v !== "object" || v === null || Array.isArray(v)) return add("invalid", `"${path || "frontmatter"}" debe tener campos "clave: valor"`);
    const p = k => (path ? `${path}.${k}` : k);
    for (const k of Object.keys(v)) if (!Object.hasOwn(fields, k)) add("invalid", `campo desconocido "${p(k)}". Permitidos: ${Object.keys(fields).join(", ")}`);
    for (const [k, spec] of Object.entries(fields)) field(p(k), spec, v[k]);
  }
  object("", SCHEMAS[type], data);

  if (isDate(data.date) && isDate(data.updated) && data.updated < data.date) add("invalid", `"updated" es anterior a "date"`);
  if (type === "certifications") {
    if (data.kind === "in-preparation") {
      for (const k of ["issued", "expires", "credentialId", "verifyUrl", "badge"])
        if (data[k]) add("invalid", `una certificación en preparación no puede tener "${k}": no debe parecer obtenida`);
    } else if (!data.issued) add("incomplete", `falta "issued" (fecha de obtención)`);
    if (isDate(data.issued) && isDate(data.expires) && data.expires < data.issued) add("invalid", `"expires" es anterior a "issued"`);
  }
  return issues;
}
