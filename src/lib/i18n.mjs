// Idiomas y textos de la interfaz. El contenido vive en content/, no aquí.
export const LANGS = ["es", "en"];
export const DEFAULT_LANG = "es";
export const LOCALE = { es: "es-CR", en: "en-US" };
export const OG_LOCALE = { es: "es_CR", en: "en_US" };

const T = {
  es: {
    skip: "Saltar al contenido", menu: "Menú", mainNav: "Principal", home: "Inicio", about: "Sobre mí", contact: "Contacto",
    viewIn: "Ver en inglés", langCode: "EN",
    heroEyebrow: "Seguridad informática",
    heroTitle: "Hola, soy Gabriel Omar Vargas Vindas.",
    heroText: "Soy estudiante de seguridad informática. En este sitio comparto lo que voy aprendiendo, mis proyectos públicos y notas sobre ciberseguridad.",
    siteTitle: "Gabriel Vargas — Seguridad informática",
    siteDescription: "Sitio personal de Gabriel Omar Vargas Vindas, estudiante de seguridad informática. Blog y proyectos públicos.",
    seeProjects: "Ver proyectos", readBlog: "Leer el blog", seeAll: "Ver todo →", seeAllGithub: "Ver todo en GitHub →",
    reposTitle: "Repositorios públicos", reposLead: "Repositorios públicos, cargados directamente desde mi GitHub.",
    reposNoJs: "Mira mis repositorios en GitHub →",
    featured: "Destacados", latestProjects: "Más recientes", latestResearch: "Últimas investigaciones", latestPosts: "Últimas entradas",
    contactLead: "¿Quieres hablar de seguridad, colaborar en un proyecto o comentar algo del blog? Escríbeme.",
    statsTitle: "Actividad publicada",
    stats: {
      projects: ["proyecto completado", "proyectos completados"], labs: ["laboratorio documentado", "laboratorios documentados"],
      research: ["investigación publicada", "investigaciones publicadas"], tools: ["herramienta desarrollada", "herramientas desarrolladas"],
      certifications: ["certificación obtenida", "certificaciones obtenidas"],
    },
    search: "Buscar", searchPlaceholder: "Palabras clave…", all: "Cualquiera", category: "Categoría", tech: "Tecnología", status: "Estado",
    level: "Dificultad", tag: "Etiqueta", sort: "Ordenar por", sortPublished: "Publicación más reciente", sortUpdated: "Actualización más reciente",
    clear: "Limpiar filtros", results: "resultados", result: "resultado", noResults: "Ninguna publicación coincide con esos filtros.",
    published: "Publicado", updated: "Actualizado", minRead: "min de lectura", viewProject: "Ver proyecto", demo: "Demostración", pdfDoc: "Documentación PDF",
    docs: "Documentación", repo: "Repositorio", onlyIn: "Solo en inglés", readIn: "Contenido en inglés",
    toc: "Contenido", progress: "Progreso de lectura", generalInfo: "Información general", technologies: "Tecnologías", author: "Autor", kind: "Tipo",
    language: "Lenguaje", version: "Versión", license: "Licencia", compatibility: "Compatibilidad", dependencies: "Dependencias", features: "Características",
    os: "Sistema operativo", role: "Función", name: "Nombre", description: "Descripción", resources: "Recursos",
    machines: "Máquinas virtuales", services: "Servicios implementados", components: "Componentes de infraestructura", labTools: "Herramientas utilizadas",
    timeline: "Cronología", date: "Fecha", event: "Evento", gallery: "Galería", documents: "Recursos descargables", preview: "Vista previa de", download: "Descargar",
    changelog: "Historial de actualizaciones", versions: "Historial de versiones", labChanges: "Historial de modificaciones", related: "Relacionado",
    frameworks: "Marcos de referencia", score: "Puntuación", vector: "Vector", source: "Fuente", reference: "Referencia", detail: "Detalle",
    archived: "Contenido archivado: se conserva como referencia y puede estar desactualizado.",
    previewBanner: "VISTA PREVIA — este contenido no está publicado", updatedOn: "Actualizado el",
    obtained: "Certificaciones obtenidas", courses: "Cursos completados", preparing: "Certificaciones en preparación",
    preparingNote: "Todavía no obtenidas. Son objetivos de estudio actuales.",
    issuer: "Emitida por", issued: "Obtenida", completed: "Completado", expires: "Vence", expired: "Vencida", credential: "Credencial", verify: "Verificar credencial", skills: "Competencias",
    notFound: "Página no encontrada", notFoundText: "La dirección no existe o el contenido cambió de lugar.", goHome: "Ir al inicio",
    moved: "Esta página cambió de dirección.", feedTitle: "Publicaciones técnicas", external: "(se abre en otra pestaña)", badge: "Insignia de", screenshotOf: "Portada de",
  },
  en: {
    skip: "Skip to content", menu: "Menu", mainNav: "Main", home: "Home", about: "About", contact: "Contact",
    viewIn: "View in Spanish", langCode: "ES",
    heroEyebrow: "Information security",
    heroTitle: "Hi, I'm Gabriel Omar Vargas Vindas.",
    heroText: "I'm an information security student. On this site I share what I'm learning, my public projects and notes on cybersecurity.",
    siteTitle: "Gabriel Vargas — Information security",
    siteDescription: "Personal site of Gabriel Omar Vargas Vindas, information security student. Blog and public projects.",
    seeProjects: "View projects", readBlog: "Read the blog", seeAll: "View all →", seeAllGithub: "View all on GitHub →",
    reposTitle: "Public repositories", reposLead: "Public repositories, loaded straight from my GitHub.",
    reposNoJs: "See my repositories on GitHub →",
    featured: "Featured", latestProjects: "Most recent", latestResearch: "Latest research", latestPosts: "Latest posts",
    contactLead: "Want to talk security, collaborate on a project or comment on a post? Get in touch.",
    statsTitle: "Published work",
    stats: {
      projects: ["completed project", "completed projects"], labs: ["documented lab", "documented labs"],
      research: ["published research piece", "published research pieces"], tools: ["tool developed", "tools developed"],
      certifications: ["certification earned", "certifications earned"],
    },
    search: "Search", searchPlaceholder: "Keywords…", all: "Any", category: "Category", tech: "Technology", status: "Status",
    level: "Difficulty", tag: "Tag", sort: "Sort by", sortPublished: "Recently published", sortUpdated: "Recently updated",
    clear: "Clear filters", results: "results", result: "result", noResults: "No publications match those filters.",
    published: "Published", updated: "Updated", minRead: "min read", viewProject: "View project", demo: "Demo", pdfDoc: "PDF documentation",
    docs: "Documentation", repo: "Repository", onlyIn: "Spanish only", readIn: "Content in Spanish",
    toc: "Contents", progress: "Reading progress", generalInfo: "General information", technologies: "Technologies", author: "Author", kind: "Type",
    language: "Language", version: "Version", license: "License", compatibility: "Compatibility", dependencies: "Dependencies", features: "Features",
    os: "Operating system", role: "Role", name: "Name", description: "Description", resources: "Resources",
    machines: "Virtual machines", services: "Services", components: "Infrastructure components", labTools: "Tools used",
    timeline: "Timeline", date: "Date", event: "Event", gallery: "Gallery", documents: "Downloads", preview: "Preview of", download: "Download",
    changelog: "Update history", versions: "Version history", labChanges: "Change history", related: "Related",
    frameworks: "Reference frameworks", score: "Score", vector: "Vector", source: "Source", reference: "Reference", detail: "Detail",
    archived: "Archived content: kept for reference and possibly out of date.",
    previewBanner: "PREVIEW — this content is not published", updatedOn: "Updated on",
    obtained: "Certifications earned", courses: "Completed courses", preparing: "Certifications in preparation",
    preparingNote: "Not earned yet. These are current study goals.",
    issuer: "Issued by", issued: "Earned", completed: "Completed", expires: "Expires", expired: "Expired", credential: "Credential", verify: "Verify credential", skills: "Skills",
    notFound: "Page not found", notFoundText: "This address does not exist or the content has moved.", goHome: "Go home",
    moved: "This page has moved.", feedTitle: "Technical publications", external: "(opens in a new tab)", badge: "Badge for", screenshotOf: "Cover of",
  },
};
export const t = lang => T[lang];

/** Secciones: carpeta de content/ = segmento de URL. */
export const SECTIONS = {
  projects: {
    es: { nav: "Proyectos", title: "Proyectos", lead: "Proyectos de ciberseguridad documentados de principio a fin.", empty: "Estoy documentando mis primeros proyectos. Mientras tanto, mi código público está en GitHub." },
    en: { nav: "Projects", title: "Projects", lead: "Cybersecurity projects documented end to end.", empty: "I'm documenting my first projects. Meanwhile, my public code is on GitHub." },
  },
  labs: {
    es: { nav: "Lab", title: "Cybersecurity Lab", lead: "Infraestructura, topologías y evolución de mi laboratorio personal.", empty: "La documentación del laboratorio aparecerá aquí cuando esté lista." },
    en: { nav: "Lab", title: "Cybersecurity Lab", lead: "Infrastructure, topologies and evolution of my personal lab.", empty: "Lab documentation will appear here when it is ready." },
  },
  research: {
    es: { nav: "Investigaciones", title: "Investigaciones y casos de estudio", lead: "Investigación técnica, análisis de incidentes y casos de estudio.", empty: "Todavía no hay investigaciones publicadas." },
    en: { nav: "Research", title: "Research and case studies", lead: "Technical research, incident analysis and case studies.", empty: "No research has been published yet." },
  },
  tools: {
    es: { nav: "Herramientas", title: "Herramientas desarrolladas", lead: "Herramientas propias de ciberseguridad y automatización.", empty: "Todavía no hay herramientas publicadas." },
    en: { nav: "Tools", title: "Tools", lead: "Security and automation tools I have built.", empty: "No tools have been published yet." },
  },
  blog: {
    es: { nav: "Blog", title: "Notas sobre seguridad informática", lead: "Lo que voy aprendiendo: laboratorios, herramientas, conceptos y proyectos.", empty: "Aún no hay entradas." },
    en: { nav: "Blog", title: "Notes on information security", lead: "What I'm learning: labs, tools, concepts and projects.", empty: "No posts yet." },
  },
  certifications: {
    es: { nav: "Certificaciones", title: "Certificaciones y formación", lead: "Certificaciones, cursos y objetivos de estudio, cada uno identificado como lo que es.", empty: "Todavía no hay certificaciones ni cursos publicados." },
    en: { nav: "Certifications", title: "Certifications and training", lead: "Certifications, courses and study goals, each labelled for what it is.", empty: "No certifications or courses have been published yet." },
  },
};

const same = (...names) => Object.fromEntries(names.map(([id, n]) => [id, { es: n, en: n }]));
export const LABELS = {
  securityCategory: same(["blue-team", "Blue Team"], ["red-team", "Red Team"], ["purple-team", "Purple Team"], ["digital-forensics", "Digital Forensics"],
    ["incident-response", "Incident Response"], ["security-architecture", "Security Architecture"], ["cloud-security", "Cloud Security"], ["network-security", "Network Security"],
    ["vulnerability-management", "Vulnerability Management"], ["security-automation", "Security Automation"], ["grc", "Governance, Risk & Compliance"],
    ["ai-security", "Artificial Intelligence & Security"], ["application-security", "Application Security"], ["malware-analysis", "Malware Analysis"]),
  blogCategory: {
    cybersecurity: { es: "Ciberseguridad", en: "Cybersecurity" }, networking: { es: "Redes", en: "Networking" }, linux: { es: "Linux", en: "Linux" },
    windows: { es: "Windows", en: "Windows" }, python: { es: "Python", en: "Python" }, ai: { es: "Inteligencia artificial", en: "Artificial intelligence" },
    automation: { es: "Automatización", en: "Automation" }, forensics: { es: "Informática forense", en: "Digital forensics" },
    "enterprise-security": { es: "Seguridad empresarial", en: "Enterprise security" }, "lab-experiences": { es: "Experiencias de laboratorio", en: "Lab experiences" },
    certifications: { es: "Certificaciones", en: "Certifications" }, "personal-learning": { es: "Aprendizaje personal", en: "Personal learning" },
  },
  status: {
    planned: { es: "Planificado", en: "Planned" }, "in-development": { es: "En desarrollo", en: "In development" }, testing: { es: "En pruebas", en: "Testing" },
    completed: { es: "Completado", en: "Completed" }, maintenance: { es: "En mantenimiento", en: "Maintenance" }, archived: { es: "Archivado", en: "Archived" },
  },
  level: {
    beginner: { es: "Básico", en: "Beginner" }, intermediate: { es: "Intermedio", en: "Intermediate" }, advanced: { es: "Avanzado", en: "Advanced" }, expert: { es: "Experto", en: "Expert" },
  },
  researchKind: {
    research: { es: "Investigación técnica", en: "Technical research" }, "incident-analysis": { es: "Análisis de incidente", en: "Incident analysis" }, "case-study": { es: "Caso de estudio", en: "Case study" },
  },
  certKind: {
    certification: { es: "Certificación", en: "Certification" }, course: { es: "Curso", en: "Course" }, "in-preparation": { es: "En preparación", en: "In preparation" },
  },
  editorial: {
    draft: { es: "Borrador", en: "Draft" }, review: { es: "En revisión", en: "In review" }, published: { es: "Publicado", en: "Published" }, archived: { es: "Archivado", en: "Archived" },
  },
};
export const label = (group, id, lang) => LABELS[group]?.[id]?.[lang] ?? id;

export const formatDate = (iso, lang) => new Date(iso + "T00:00:00Z")
  .toLocaleDateString(LOCALE[lang], { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
