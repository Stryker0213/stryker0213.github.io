# Informe técnico

## 1. Diagnóstico de la arquitectura original

Sitio estático en HTML, CSS y JavaScript sin framework ni compilación, servido por GitHub Pages desde la raíz de `main`: `index.html`, `blog.html` y `post.html`.

**Bien resuelto:** identidad visual clara y ligera, textos insertados con `textContent`, Markdown saneado con DOMPurify y `slug` validado.

**Limitaciones para un portafolio:**

- El contenido se cargaba en el navegador: sin JavaScript no había artículos, y al compartir un enlace todas las entradas tenían la misma vista previa.
- `posts.json` se mantenía a mano, y `draft: true` solo ocultaba la entrada: el archivo seguía siendo accesible.
- Pages publicaba **todo** el repositorio, por lo que ningún borrador podía ser privado.
- Cabecera y pie estaban duplicados en cada página.
- No había CSP, sitemap, RSS, canonical ni menú para móvil, y las tipografías venían de un tercero.

## 2. Decisiones y cambios

- **Generador propio en Node, sin framework.** Se conservan HTML, CSS y JavaScript puros en el navegador. Un framework habría supuesto reescribir el sitio.
- **Compilación previa a `dist/`.** Es lo que permite que los borradores no salgan. Se despliega con GitHub Actions.
- **Solo se publica lo referenciado.** Un recurso llega a producción si lo usa una página visible.
- **`drafts/` ignorado por git**, porque el repositorio es público.
- **Mejora progresiva.** Todo se lee sin JavaScript; este añade filtros, copiar, visor, índice activo y diagramas.
- **Mermaid (2,6 MB) solo se carga en páginas con diagramas.** El resaltado de código se hace al compilar.
- **Diagramas:** Mermaid con visor y zoom, como base para añadir más interacción después.

**Funcionalidad anterior:** se mantienen la portada, los repositorios desde GitHub con sus ajustes, el blog y el contacto. `/blog.html` y `/post.html?slug=…` redirigen a las direcciones nuevas. `js/config.js` pasa a `site.config.mjs`; marked se usa al compilar y sanitize-html sustituye a DOMPurify.

**Ajustes visuales:** el gris secundario es algo más oscuro por contraste, la cabecera es más ancha para el menú y los enlaces del texto van subrayados. Las tipografías son las mismas, alojadas en el sitio.

**Contenido:** no se ha inventado nada. «Sobre mí» reutiliza frases que ya estaban en la portada y en la primera entrada. Las secciones sin publicaciones muestran un mensaje discreto y no se indexan; con `hideEmptySections: true` desaparecen del menú.

## 3. Estructura

```text
content/<tipo>/<slug>[.en].md   Publicaciones (projects labs research tools blog certifications pages)
public/assets/<tipo>/<slug>/    Recursos de cada publicación
public/css, public/js           Estilos y JavaScript del navegador
drafts/                         Borradores privados (ignorado por git)
templates/                      Plantilla de cada tipo
scripts/                        Comandos new, promote, dev y check-external
src/build.mjs                   Orquesta la compilación
src/lib/                        Contenido, esquema, seguridad, recursos, Markdown, enlaces, RSS e imágenes sociales
src/templates/                  Componentes visuales
tests/                          Pruebas
site.config.mjs                 Ajustes del sitio
.github/workflows/site.yml      Validación y despliegue
```

Para añadir un campo: `src/lib/schema.mjs` y la plantilla visual. Para una categoría: `LABELS` en `src/lib/i18n.mjs`. Para una sección nueva: `SCHEMAS`, `SECTIONS` y un archivo en `templates/`.

## 4. Revisión de seguridad

| Riesgo | Medida |
|---|---|
| XSS | Plantillas con escape automático; HTML de Markdown filtrado por lista de permitidos; CSP sin scripts en línea |
| CSP | En `<meta>`: `default-src 'none'` y permisos mínimos. `style-src 'unsafe-inline'` solo en páginas con Mermaid, que lo necesita |
| Enlaces | Solo `https:` en metadatos; `javascript:` y similares se rechazan; los externos llevan `noopener noreferrer` |
| Borradores | Excluidos de páginas, recursos, sitemap, RSS y buscador, con prueba automática |
| Secretos e IP públicas | Se buscan patrones conocidos en textos, adjuntos de texto y SVG. El registro no muestra el valor |
| Metadatos | EXIF, GPS y XMP eliminados de imágenes, y autor, programa y XMP de los PDF |
| Archivos | Lista de extensiones, control de rutas y rechazo de SVG con contenido activo |
| Dependencias | Versiones fijadas en `package-lock.json`, instalación sin scripts, acciones fijadas por commit y Dependabot mensual |
| Permisos de CI | Solo lectura; la escritura en Pages se limita al trabajo de despliegue |
| Formularios | No hay ninguno que envíe datos; `form-action 'none'` |
| Panel de administración | No existe ni hace falta |

**Límites conocidos:**

- GitHub Pages no permite definir cabeceras HTTP. `frame-ancestors`, `X-Content-Type-Options` y `Permissions-Policy` no se pueden aplicar desde `<meta>`; harían falta Cloudflare u otro alojamiento. Valores sugeridos: `X-Content-Type-Options: nosniff`, `Content-Security-Policy: frame-ancestors 'none'`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`. Activa además **Enforce HTTPS** en Settings → Pages.
- La detección de secretos reduce el riesgo, no lo elimina. No ve el texto dentro de imágenes, PDF ni zip.
- La portada consulta la API de GitHub desde el navegador del visitante, igual que antes.

## 5. Pruebas

`npm test` (12 pruebas, también en CI): exclusión de borradores, archivado, enlaces rotos, XSS, metadatos, rutas, validación, detección de datos sensibles, plantillas, traducciones y compilación del sitio real.

`npm run test:browser` (16 comprobaciones con Chromium), sobre el sitio real (18 páginas) y uno temporal con todos los tipos de contenido (24 páginas):

| Ancho | Desborde horizontal | Errores de consola o CSP | WCAG 2.2 A/AA (axe) |
|---|---|---|---|
| 320 px | Ninguno | Ninguno | — |
| 390 px | Ninguno | Ninguno | Sin fallos |
| 768 px | Ninguno | Ninguno | — |
| 1024 px | Ninguno | Ninguno | — |
| 1440 px | Ninguno | Ninguno | Sin fallos |

También cubre filtros y buscador, menú con teclado, Mermaid, copiar código, visor, PDF, índice, progreso, repositorios de GitHub (con respuesta simulada), redirecciones antiguas y lectura sin JavaScript.

**No comprobado:** Safari y Firefox, dispositivos físicos, lectores de pantalla, el despliegue real en GitHub Pages y la vista previa real de LinkedIn. axe detecta solo parte de los problemas de accesibilidad.

## 6. Mejoras futuras

1. Añadir correo y LinkedIn en `site.config.mjs`.
2. Cabeceras HTTP completas mediante Cloudflare.
3. Buscador global cuando haya volumen suficiente (hoy cada listado tiene el suyo).
4. Paginación al superar unas 50 publicaciones por sección.
5. Matriz visual de MITRE ATT&CK cuando existan investigaciones que la justifiquen.
6. Repositorio privado para respaldar `drafts/`.
