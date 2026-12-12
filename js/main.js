// ===== Utilidades compartidas =====
const CFG = window.SITE_CONFIG;

function el(tag, attrs = {}, text) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text; // textContent: evita inyección de HTML
  return node;
}

function formatDate(iso) {
  const d = new Date(iso.length === 10 ? iso + "T00:00:00" : iso);
  return d.toLocaleDateString("es-CR", { year: "numeric", month: "long", day: "numeric" });
}

async function loadPosts() {
  const res = await fetch("blog/posts.json", { cache: "no-cache" });
  if (!res.ok) throw new Error("No se pudo cargar posts.json");
  const posts = await res.json();
  return posts
    .filter(p => !p.draft)
    .sort((a, b) => b.date.localeCompare(a.date));
}

function renderPostItem(p) {
  const li = el("li", { class: "post-item" });
  const time = el("time", { datetime: p.date }, formatDate(p.date));
  const a = el("a", { class: "title", href: "post.html?slug=" + encodeURIComponent(p.slug) }, p.title);
  li.append(time, a);
  if (p.summary) li.append(el("p", {}, p.summary));
  if (p.tags && p.tags.length) {
    const tags = el("div", { class: "tags" });
    p.tags.forEach(t => tags.append(el("span", { class: "tag" }, t)));
    li.append(tags);
  }
  return li;
}

// ===== Proyectos desde GitHub =====
async function loadRepos() {
  const box = document.getElementById("repos");
  if (!box) return;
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

    box.innerHTML = "";
    if (!list.length) {
      box.append(el("p", { class: "status" }, "Pronto publicaré mis primeros proyectos aquí."));
      return;
    }

    list.forEach(r => {
      const card = el("a", { class: "card", href: r.homepage || r.html_url, target: "_blank", rel: "noopener" });
      card.append(el("h3", {}, r.name));
      card.append(el("p", {}, r.description || "Sin descripción todavía."));
      const meta = el("div", { class: "meta" });
      if (r.language) {
        const lang = el("span");
        lang.append(el("span", { class: "dot" }), document.createTextNode(r.language));
        meta.append(lang);
      }
      if (r.stargazers_count) meta.append(el("span", {}, "★ " + r.stargazers_count));
      meta.append(el("span", {}, "Actualizado " + formatDate(r.pushed_at)));
      card.append(meta);
      box.append(card);
    });
  } catch (err) {
    console.warn(err);
    box.innerHTML = "";
    const p = el("p", { class: "status" }, "No se pudieron cargar los proyectos en este momento. ");
    const a = el("a", { href: `https://github.com/${CFG.githubUser}`, target: "_blank", rel: "noopener" }, "Míralos en GitHub →");
    p.append(a);
    box.append(p);
  }
}

// ===== Últimas entradas en la portada =====
async function loadLatestPosts() {
  const ul = document.getElementById("latest-posts");
  if (!ul) return;
  try {
    const posts = (await loadPosts()).slice(0, CFG.latestPosts);
    ul.innerHTML = "";
    if (!posts.length) { ul.append(el("li", { class: "status" }, "Aún no hay entradas.")); return; }
    posts.forEach(p => ul.append(renderPostItem(p)));
  } catch (err) {
    console.warn(err);
    ul.innerHTML = "";
    ul.append(el("li", { class: "status" }, "No se pudieron cargar las entradas."));
  }
}

const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();
loadRepos();
loadLatestPosts();
