// ===== Configuración del sitio =====
// Único archivo de ajustes. Todo lo que pongas aquí es PÚBLICO: nunca escribas claves ni tokens.
export default {
  url: "https://strykersegurity.info",
  author: "Gabriel Omar Vargas Vindas",
  shortName: "Gabriel Vargas",

  // Proyectos cargados desde la API pública de GitHub (portada)
  github: {
    user: "Stryker0213",
    maxRepos: 6,        // cuántos repositorios mostrar
    hideForks: true,    // ocultar repos que son forks de otros
    hideRepos: [],      // nombres de repos que no quieres mostrar, ej: ["prueba", "tarea-1"]
  },

  // Portada
  latest: { projects: 4, research: 3, tools: 4, blog: 3, certifications: 4 },

  // true = las secciones sin publicaciones no aparecen en el menú (su página sigue existiendo).
  hideEmptySections: false,

  // Buscador y filtros: aparecen en un listado a partir de esta cantidad de publicaciones.
  minItemsForFilters: 2,

  // Enlaces de contacto. Agrega aquí los tuyos, por ejemplo:
  //   { label: { es: "Correo", en: "Email" }, url: "mailto:tu-correo@strykersegurity.info" },
  //   { label: "LinkedIn", url: "https://www.linkedin.com/in/tu-usuario" },
  contact: [
    { label: "GitHub", url: "https://github.com/Stryker0213" },
  ],
};
