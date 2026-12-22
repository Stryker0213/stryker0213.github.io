// ===== Mejoras progresivas: el contenido ya viene en el HTML; esto solo añade interacción =====
const LANG = document.documentElement.lang === "en" ? "en" : "es";
const TEXT = {
  es: { copy: "Copiar", copied: "Copiado", copyFail: "No se pudo copiar", close: "Cerrar", zoom: "Ampliar imagen", zoomDiagram: "Ampliar diagrama", viewer: "Visor de imagen", zoomIn: "Acercar", zoomOut: "Alejar", code: "Código", diagram: "Diagrama",
    noRepos: "Pronto publicaré mis primeros proyectos aquí.", noDescription: "Sin descripción todavía.", updated: "Actualizado", repoFail: "No se pudieron cargar los proyectos en este momento. ", seeGithub: "Míralos en GitHub →" },
  en: { copy: "Copy", copied: "Copied", copyFail: "Could not copy", close: "Close", zoom: "Enlarge image", zoomDiagram: "Enlarge diagram", viewer: "Image viewer", zoomIn: "Zoom in", zoomOut: "Zoom out", code: "Code", diagram: "Diagram",
    noRepos: "I'll publish my first projects here soon.", noDescription: "No description yet.", updated: "Updated", repoFail: "Projects could not be loaded right now. ", seeGithub: "See them on GitHub →" },
}[LANG];

function el(tag, attrs = {}, text) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text; // textContent: evita inyección de HTML
  return node;
}

function formatDate(iso) {
  const d = new Date(iso.length === 10 ? iso + "T00:00:00" : iso);
  return d.toLocaleDateString(LANG === "en" ? "en-US" : "es-CR", { year: "numeric", month: "long", day: "numeric" });
}

// ===== Proyectos desde GitHub =====
async function loadRepos() {
  const box = document.getElementById("repos");
  if (!box) return;
  const CFG = {
    githubUser: box.dataset.user, maxRepos: Number(box.dataset.max),
    hideForks: box.dataset.hideForks === "true", hideRepos: box.dataset.hide.split(","),
  };
  box.replaceChildren(el("div", { class: "skeleton" }), el("div", { class: "skeleton" }));
  const cacheKey = "repos:" + CFG.githubUser;
  let repos;

  try {
    const cached = sessionStorage.getItem(cacheKey);
    if (cached) repos = JSON.parse(cached);
  } catch (_) { /* sin almacenamiento disponible */ }

  try {
    if (!repos) {
      const res = await fetch(`https://api.github.com/users/${CFG.githubUser}/repos?per_page=100&sort=updated`);
      if (!res.ok) throw new Error("GitHub respondió " + res.status);
      repos = await res.json();
      try { sessionStorage.setItem(cacheKey, JSON.stringify(repos)); } catch (_) {}
    }

    const list = repos
      .filter(r => !(CFG.hideForks && r.fork))
      .filter(r => !CFG.hideRepos.includes(r.name))
      .sort((a, b) => (b.stargazers_count - a.stargazers_count) || b.pushed_at.localeCompare(a.pushed_at))
      .slice(0, CFG.maxRepos);

    box.replaceChildren();
    if (!list.length) {
      box.append(el("p", { class: "status" }, TEXT.noRepos));
      return;
    }

    list.forEach(r => {
      const card = el("a", { class: "card", href: /^https?:\/\//i.test(r.homepage || "") ? r.homepage : r.html_url, target: "_blank", rel: "noopener noreferrer" });
      card.append(el("h" + box.dataset.level, {}, r.name));
      card.append(el("p", {}, r.description || TEXT.noDescription));
      const meta = el("div", { class: "meta" });
      if (r.language) {
        const lang = el("span");
        lang.append(el("span", { class: "dot" }), document.createTextNode(r.language));
        meta.append(lang);
      }
      if (r.stargazers_count) meta.append(el("span", {}, "★ " + r.stargazers_count));
      meta.append(el("span", {}, TEXT.updated + " " + formatDate(r.pushed_at)));
      card.append(meta);
      box.append(card);
    });
  } catch (err) {
    console.warn(err);
    box.replaceChildren();
    const p = el("p", { class: "status" }, TEXT.repoFail);
    const a = el("a", { href: `https://github.com/${CFG.githubUser}`, target: "_blank", rel: "noopener noreferrer" }, TEXT.seeGithub);
    p.append(a);
    box.append(p);
  }
}

// ===== Menú móvil =====
function initMenu() {
  const button = document.querySelector(".nav-toggle"), menu = document.getElementById("nav-links");
  if (!button || !menu) return;
  const set = open => { button.setAttribute("aria-expanded", String(open)); menu.classList.toggle("open", open); };
  button.addEventListener("click", () => set(button.getAttribute("aria-expanded") !== "true"));
  menu.addEventListener("click", e => { if (e.target.closest("a")) set(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && menu.classList.contains("open")) { set(false); button.focus(); } });
}

// ===== Buscador, filtros y orden =====
const normalize = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function initFilters() {
  const bar = document.querySelector("[data-filters]"), list = document.querySelector("[data-list]");
  if (!bar || !list) return;
  const items = [...list.querySelectorAll("[data-item]")];
  const index = new Map(items.map(i => [i, normalize(i.dataset.search)]));
  const controls = [...bar.querySelectorAll("[data-filter]")];
  const count = bar.querySelector("[data-count]"), empty = document.querySelector("[data-empty]");
  const params = new URLSearchParams(location.search);
  for (const c of controls) {
    const v = params.get(c.dataset.filter);
    if (v && (c.tagName !== "SELECT" || [...c.options].some(o => o.value === v))) c.value = v;
  }

  function apply() {
    const words = [], wanted = [];
    let sort = "published";
    const url = new URLSearchParams();
    for (const c of controls) {
      const { filter } = c.dataset, value = c.value.trim();
      if (filter === "q") words.push(...normalize(value).split(/\s+/).filter(Boolean));
      else if (filter === "sort") sort = value;
      else if (value) wanted.push([filter, value]);
      if (value && !(filter === "sort" && value === "published")) url.set(filter, value);
    }
    let shown = 0;
    for (const i of items) {
      const ok = words.every(w => index.get(i).includes(w)) && wanted.every(([k, v]) => i.dataset[k].split("|").includes(v));
      i.hidden = !ok;
      if (ok) shown++;
    }
    list.append(...[...items].sort((a, b) => b.dataset[sort].localeCompare(a.dataset[sort])));
    count.textContent = shown + " " + (shown === 1 ? bar.dataset.one : bar.dataset.many);
    empty.hidden = shown > 0;
    history.replaceState(null, "", location.pathname + (url.size ? "?" + url : "") + location.hash);
  }
  bar.addEventListener("input", apply);
  bar.querySelector("[data-clear]").addEventListener("click", () => {
    for (const c of controls) c.value = c.dataset.filter === "sort" ? "published" : "";
    apply();
  });
  bar.hidden = false;
  apply();
}

// ===== Página de publicación =====
function initCopy() {
  if (!navigator.clipboard) return;
  for (const pre of document.querySelectorAll(".prose pre:not(.mermaid)")) {
    const wrap = el("div", { class: "code" }), button = el("button", { type: "button", class: "copy" }, TEXT.copy);
    const say = text => { button.textContent = text; setTimeout(() => { button.textContent = TEXT.copy; }, 2000); };
    button.setAttribute("aria-live", "polite");
    button.addEventListener("click", () => navigator.clipboard.writeText(pre.innerText.replace(/\n$/, "")).then(() => say(TEXT.copied), () => say(TEXT.copyFail)));
    pre.replaceWith(wrap);
    pre.tabIndex = 0; // el código ancho se puede desplazar con el teclado
    pre.setAttribute("role", "region");
    pre.setAttribute("aria-label", TEXT.code);
    wrap.append(button, pre);
  }
}

function initProgress() {
  const bar = document.querySelector(".progress span"), article = document.querySelector("[data-article]");
  if (!bar || !article) return;
  let queued = false;
  const update = () => {
    queued = false;
    const r = article.getBoundingClientRect(), total = r.height - innerHeight;
    const done = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : r.bottom <= innerHeight ? 1 : 0;
    bar.style.transform = `scaleX(${done})`;
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  update();
}

function initToc() {
  const toc = document.querySelector(".toc");
  if (!toc) return;
  if (!matchMedia("(min-width: 1100px)").matches) toc.querySelector("details").open = false;
  const links = new Map([...toc.querySelectorAll("a")].map(a => [decodeURIComponent(a.hash.slice(1)), a]));
  const observer = new IntersectionObserver(entries => {
    const hit = entries.filter(e => e.isIntersecting)[0];
    if (!hit) return;
    links.forEach(a => a.removeAttribute("aria-current"));
    links.get(hit.target.id).setAttribute("aria-current", "true");
  }, { rootMargin: "-80px 0px -70% 0px" });
  for (const id of links.keys()) { const h = document.getElementById(id); if (h) observer.observe(h); }
}

// Visor con zoom para imágenes y diagramas.
let viewer;
function openViewer(node, name) {
  if (!viewer) {
    viewer = el("dialog", { class: "viewer" });
    const tools = el("div", { class: "viewer-tools" }), stage = el("div", { class: "viewer-stage", tabindex: "0", role: "region", "aria-label": TEXT.viewer });
    let scale = 1;
    const zoom = k => { scale = Math.min(6, Math.max(1, scale * k)); stage.style.setProperty("--zoom", scale); };
    const add = (text, name, fn) => { const b = el("button", { type: "button", "aria-label": name }, text); b.addEventListener("click", fn); tools.append(b); };
    add("−", TEXT.zoomOut, () => zoom(1 / 1.4));
    add("+", TEXT.zoomIn, () => zoom(1.4));
    add("×", TEXT.close, () => viewer.close());
    viewer.append(tools, stage);
    viewer.addEventListener("click", e => { if (e.target === viewer) viewer.close(); });
    viewer.show = (n) => { scale = 1; zoom(1); stage.replaceChildren(n); viewer.showModal(); };
    document.body.append(viewer);
  }
  viewer.setAttribute("aria-label", name || TEXT.viewer);
  viewer.show(node);
}

function initZoom() {
  for (const a of document.querySelectorAll("a.zoom")) {
    const img = a.querySelector("img");
    a.setAttribute("aria-label", TEXT.zoom + ": " + img.alt);
    a.addEventListener("click", e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      openViewer(el("img", { src: a.href, alt: img.alt }), img.alt);
    });
  }
}

async function initMermaid() {
  const nodes = [...document.querySelectorAll("pre.mermaid")];
  if (!nodes.length || !window.mermaid) return;
  mermaid.initialize({
    startOnLoad: false, securityLevel: "strict", theme: "base", fontFamily: "Inter, system-ui, sans-serif",
    themeVariables: { primaryColor: "#f0fdfa", primaryBorderColor: "#0f766e", primaryTextColor: "#1c1917", lineColor: "#6b645f", secondaryColor: "#f5f5f4", tertiaryColor: "#fafaf9" },
  });
  await document.fonts?.ready;
  for (const node of nodes) {
    try { await mermaid.run({ nodes: [node] }); } catch (err) { console.warn(err); continue; } // si falla, queda visible el texto del diagrama
    const svg = node.querySelector("svg");
    if (!svg) continue;
    if (!svg.hasAttribute("aria-labelledby")) { // sin accTitle, el diagrama toma el nombre de su apartado
      const heading = [...document.querySelectorAll(".prose h2, .prose h3")].filter(h => h.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING).pop();
      svg.setAttribute("aria-label", TEXT.diagram + (heading ? ": " + heading.textContent : ""));
    }
    const button = el("button", { type: "button", class: "link-button" }, TEXT.zoomDiagram);
    button.addEventListener("click", () => openViewer(svg.cloneNode(true), TEXT.zoomDiagram));
    node.after(button);
  }
}

function initPdf() {
  for (const d of document.querySelectorAll("details.pdf")) d.addEventListener("toggle", () => {
    const f = d.querySelector("iframe");
    if (d.open && !f.src) f.src = f.dataset.src; // el PDF solo se descarga si se pide verlo
  });
}

function initExpired() {
  const today = new Date().toISOString().slice(0, 10);
  for (const b of document.querySelectorAll("[data-expires]")) b.hidden = b.dataset.expires >= today;
}

initMenu();
initFilters();
initCopy();
initProgress();
initToc();
initZoom();
initPdf();
initExpired();
initMermaid();
loadRepos();
