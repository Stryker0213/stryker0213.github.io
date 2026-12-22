// Detección de información sensible en contenido, adjuntos de texto y SVG.
const SECRETS = [
  [/-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY/, "clave privada"],
  [/\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/, "clave de acceso de AWS"],
  [/\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{50,})\b/, "token de GitHub"],
  [/\bAIza[0-9A-Za-z_-]{35}\b/, "clave de API de Google"],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}/, "token de Slack"],
  [/\bsk-[A-Za-z0-9_-]{32,}/, "clave de API"],
  [/\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/, "token JWT"],
  [/\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@<>]+:(?!\*+@|<|\$|x+@)[^\s/@<>]+@/i, "URL con credenciales"],
  // Exige un dígito y descarta llamadas a funciones, para no marcar prosa ni código de ejemplo.
  [/\b(?:password|passwd|contraseña|clave|secret|api[_-]?key|token)\b["']?\s*[:=]\s*["']?(?!\*|x{3,}|<|\$|\{|changeme|example|ejemplo|redact)(?![\w.]*\()(?=[^\s"'<>]*\d)[^\s"'<>*]{8,}/i, "posible contraseña o token"],
];

/** Rangos que no identifican a nadie: privados, documentación, loopback, multicast… */
function isSafeIP([a, b, c]) {
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254) ||
    (a === 100 && b >= 64 && b <= 127) || (a === 192 && b === 0 && (c === 2 || c === 0)) || (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) || (a === 203 && b === 0 && c === 113);
}

export function scanSensitive(text, allowedIPs = []) {
  const found = [];
  text.split("\n").forEach((line, i) => {
    // Nunca se imprime el valor: los registros de CI son públicos.
    for (const [re, name] of SECRETS) if (re.test(line)) found.push(`línea ${i + 1}: ${name}`);
    for (const m of line.matchAll(/(?<![\d.])(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?![\d.]*\d)/g)) {
      const o = m.slice(1, 5).map(Number);
      if (o.every(n => n <= 255) && !isSafeIP(o) && !allowedIPs.includes(m[0]))
        found.push(`línea ${i + 1}: dirección IPv4 pública (sustitúyela por 203.0.113.x o, si es un dato público, decláralo en allowPublicIPs)`);
    }
  });
  return found;
}

export const svgIsActive = svg => /<script|<foreignObject|\son[a-z]+\s*=|javascript:|<!ENTITY|(?:href|src)\s*=\s*["']\s*(?!#|data:image\/)/i.test(svg);
