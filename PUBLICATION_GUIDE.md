# Guía de publicación

Cada publicación es un archivo Markdown. No hace falta tocar HTML, CSS ni JavaScript: las tarjetas, los filtros, la portada, los indicadores, el sitemap y el RSS se generan solos.

## Antes de empezar (una sola vez)

1. En GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**. Hazlo *antes* de fusionar esta versión en `main`; con el modo anterior ("Deploy from a branch") el sitio dejaría de funcionar y las carpetas internas quedarían accesibles.
2. En tu computadora: instala [Node.js 22 o superior](https://nodejs.org), clona el repositorio y ejecuta `npm ci`.

## Lo más importante: el repositorio es público

| Lugar | ¿Sale en la web? | ¿Se ve en GitHub? |
|---|---|---|
| `drafts/` | No | **No** (git lo ignora) |
| `content/` con `editorial: draft` o `review` | No | **Sí**, si haces commit |
| `content/` con `editorial: published` | Sí | Sí |

Los borradores que deban ser privados van en `drafts/`. Como git los ignora, solo existen en tu computadora: haz tu propia copia de seguridad. Borrar un archivo publicado no lo borra del historial de git; si se filtra una clave, revócala.

## Publicar en cinco pasos

```bash
npm run new -- projects mi-proyecto
```

1. Se crean `drafts/projects/mi-proyecto.md` y la carpeta `drafts/assets/projects/mi-proyecto/` para sus imágenes y documentos.
2. Rellena la plantilla y mírala con la vista previa, que se recompila al guardar:

```bash
npm run dev
```

3. Pásala a publicada. El comando comprueba los metadatos, busca información sensible y limpia los metadatos de imágenes y PDF; si algo falla, no mueve nada:

```bash
npm run promote -- projects mi-proyecto
```

4. Comprueba el resultado final:

```bash
npm run build
```

5. Haz commit en una rama y abre un pull request. GitHub ejecuta las pruebas. **Al fusionar en `main` se publica en la web.**

Tipos: `projects`, `labs`, `research`, `tools`, `blog`, `certifications`. El nombre del archivo es la dirección: `mi-proyecto.md` → `/projects/mi-proyecto/`. Usa minúsculas, números y guiones, y no lo cambies después de publicar, porque rompería los enlaces compartidos.

## Estados

**Estado editorial** (`editorial`): decide qué se publica.

| Valor | Efecto |
|---|---|
| `draft` | Borrador. Solo en la vista previa |
| `review` | En revisión. Solo en la vista previa |
| `published` | Visible en todas partes |
| `archived` | Conserva su dirección con un aviso, pero sale de listados, portada, buscadores, sitemap y RSS |

**Estado de desarrollo** (`status`): describe el proyecto y no afecta a su visibilidad. Valores: `planned`, `in-development`, `testing`, `completed`, `maintenance`, `archived`.

Para retirar algo por completo, cambia `editorial` a `draft` o borra el archivo. Seguirá en el historial de git.

## Escribir

### Metadatos

Van al inicio, entre dos líneas `---`. En las plantillas, los opcionales están comentados con `#`: quita el `#` de los que uses y borra el resto. Un campo mal escrito o con un valor no permitido detiene la compilación e indica las opciones válidas.

- Fechas: `2026-12-31`.
- Versiones, entre comillas: `version: "1.0"`.
- Textos con `:` o `#`, entre comillas.
- Enlaces: siempre `https://`.

Campos comunes: `title`, `summary` y `date` (obligatorios), `updated`, `tags`, `cover`, `coverAlt`, `author`, `related`, `gallery`, `downloads`, `changelog`.

### Texto

Los títulos `##` y `###` forman el índice. **Un apartado sin contenido no aparece en la página**, así que puedes dejar los de la plantilla que aún no tengas. Las notas `<!-- … -->` tampoco se publican.

- **Código:** tres acentos graves y el lenguaje (`python`, `bash`, `powershell`, `yaml`…). El resaltado y el botón de copiar son automáticos.
- **Diagramas:** un bloque de código con el lenguaje `mermaid`. Se pueden ampliar.
- **Imágenes:** `![Descripción de lo que se ve](captura.png "Pie opcional")`. La descripción es obligatoria. El archivo va en la carpeta de recursos de la publicación.
- **Enlaces internos:** `[texto](/projects/otro/)`. Si no existe o no está publicado, la compilación se detiene.
- **Tablas:** Markdown normal; en móvil se desplazan.
- **Archivos:** imágenes, PDF, zip y texto (`txt md csv json yml py sh ps1 rules yar conf`), máximo 25 MB. Los PDF de `downloads` tienen vista previa.

Los bloques creados desde metadatos aparecen al final, o donde escribas su marcador en una línea sola, por ejemplo `[[timeline]]`:

| Tipo | Marcadores |
|---|---|
| Todos, salvo certificaciones | `[[gallery]]` `[[downloads]]` `[[changelog]]` |
| `projects` | `[[frameworks]]` |
| `research` | `[[timeline]]` `[[frameworks]]` |
| `labs` | `[[machines]]` `[[services]]` `[[components]]` `[[tools]]` |
| `tools` | `[[features]]` `[[compatibility]]` `[[dependencies]]` |

## Por tipo de publicación

### Proyectos

Obligatorios: `category`, `level`, `status`. Opcionales: `technologies`, `github`, `demo`, `docs`, `pdf`, `featured: true` (portada, en Destacados). La plantilla trae los apartados de resumen a referencias.

### Laboratorios

`machines`, `services`, `components` y `tools` generan tablas. Dibuja la topología con Mermaid y **nunca uses tus direcciones reales**: hay rangos para documentación (`192.0.2.x`, `198.51.100.x`, `203.0.113.x`). Un proyecto con `related: [labs/mi-lab]` aparece también en la página del laboratorio.

### Investigaciones

Obligatorios: `category` y `kind` (`research`, `incident-analysis`, `case-study`). `timeline` es la cronología. `frameworks` admite MITRE ATT&CK, NIST CSF, OWASP, CIS, ISO 27001, CVE, CWE y CVSS: solo se muestra lo que escribas, y una CVSS exige puntuación, vector y fuente. Si necesitas mostrar una IP pública como indicador, decláralo: `allowPublicIPs: ["…"]`.

### Herramientas

Obligatorios: `language` y `status`. `changelog` con `version` es el historial de versiones. Instalación y uso van en el texto.

### Blog

Obligatorio: `category`. Los artículos relacionados se calculan por etiquetas y categoría.

### Certificaciones

`kind` separa lo que es cada cosa:

- `certification`: obtenida. Requiere `issued`.
- `course`: curso completado. Requiere `issued`.
- `in-preparation`: no admite fechas, credencial, enlace ni insignia, para que no parezca obtenida.

Solo las `certification` vigentes cuentan en la portada. Con `expires`, el aviso «Vencida» aparece solo.

## Traducciones

La versión en inglés es otro archivo con el mismo nombre terminado en `.en.md`:

```bash
npm run new -- projects mi-proyecto --en
```

Comparten la carpeta de recursos y no son obligatorias. Sin traducción, la publicación sigue en el listado del otro idioma con la etiqueta «Spanish only» o «Solo en inglés».

## Actualizar algo publicado

Edita el archivo en `content/`, pon la fecha en `updated`, añade una línea a `changelog`, ejecuta `npm run build` y abre un pull request. Los recursos nuevos van en `public/assets/<tipo>/<slug>/`. Ojo: los que copies ahí a mano salen limpios en la web, pero el original queda en GitHub con sus metadatos.

## Desplegar y revertir

- **Desplegar:** fusionar en `main`. El progreso está en la pestaña Actions. Si hay errores, la web se queda como estaba.
- **Repetir:** Actions → Sitio → Run workflow.
- **Revertir:** botón Revert del pull request y fusionar el nuevo.

## Lista de revisión

- [ ] Las capturas no muestran nombres, correos, IP públicas, dominios internos, tokens ni pestañas ajenas. *Esto no se detecta automáticamente.*
- [ ] Tengo permiso para publicar los datos, y el trabajo se hizo en entornos propios o autorizados.
- [ ] Las métricas son mediciones reales y digo cómo se obtuvieron.
- [ ] `npm run build` termina sin errores y he leído los avisos.

## Problemas frecuentes

| Mensaje | Solución |
|---|---|
| `todavía contiene el texto TODO` | Falta rellenar ese campo |
| `debe ser texto… entre comillas` | `version: "1.0"` en vez de `version: 1.0` |
| `enlace roto` | El destino no existe, no está publicado o le falta la `/` inicial |
| `no existe el recurso` | Revisa el nombre exacto, mayúsculas incluidas, y la carpeta |
| `información sensible` | Quita el dato. Si es una IP pública legítima, usa `allowPublicIPs` |
| `recurso no usado` | Solo es un aviso: ese archivo no se publica |
