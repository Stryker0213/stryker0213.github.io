# strykersegurity.info

Sitio personal y portafolio de ciberseguridad de Gabriel Omar Vargas Vindas. HTML estático generado desde Markdown, alojado en GitHub Pages.

- **Publicar contenido:** [PUBLICATION_GUIDE.md](PUBLICATION_GUIDE.md)
- **Arquitectura, seguridad y pruebas:** [docs/INFORME.md](docs/INFORME.md)
- **Ajustes del sitio:** [site.config.mjs](site.config.mjs)

Requiere Node.js 22 o superior.

| Comando | Qué hace |
|---|---|
| `npm ci` | Instala las dependencias |
| `npm run dev` | Vista previa con borradores en http://localhost:8080 |
| `npm run new -- projects mi-proyecto` | Crea un borrador privado desde la plantilla |
| `npm run promote -- projects mi-proyecto` | Valida el borrador y lo pasa a publicado |
| `npm run build` | Compila en `dist/` lo que se publicará; falla si hay errores |
| `npm run serve` | Sirve `dist/` para revisarlo |
| `npm test` | Pruebas automáticas |
| `npm run test:browser` | Pruebas en navegador (requiere Playwright) |
| `npm run check:external` | Comprueba los enlaces externos por red |
