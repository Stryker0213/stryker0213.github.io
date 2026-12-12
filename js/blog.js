// ===== Lista del blog y página de entrada =====
// Usa las funciones de main.js (loadPosts, renderPostItem, el, formatDate).

async function renderBlogList() {
  const ul = document.getElementById("all-posts");
  if (!ul) return;
  try {
    const posts = await loadPosts();
    ul.innerHTML = "";
    if (!posts.length) { ul.append(el("li", { class: "status" }, "Aún no hay entradas.")); return; }
    posts.forEach(p => ul.append(renderPostItem(p)));
  } catch (err) {
    console.warn(err);
    ul.innerHTML = "";
    ul.append(el("li", { class: "status" }, "No se pudieron cargar las entradas."));
  }
}

async function renderPost() {
  const article = document.getElementById("post");
  if (!article) return;
  const slug = new URLSearchParams(location.search).get("slug") || "";
  const titleEl = document.getElementById("post-title");
  const dateEl = document.getElementById("post-date");
  const body = document.getElementById("post-body");

  // Solo se permiten nombres de archivo simples (evita rutas como ../../algo)
  if (!/^[a-z0-9-]+$/.test(slug)) {
    titleEl.textContent = "Entrada no encontrada";
    return;
  }

  try {
    const posts = await loadPosts();
    const meta = posts.find(p => p.slug === slug);
    if (!meta) { titleEl.textContent = "Entrada no encontrada"; return; }

    const res = await fetch(`blog/posts/${slug}.md`, { cache: "no-cache" });
    if (!res.ok) throw new Error("No se encontró el archivo " + slug + ".md");
    const md = await res.text();

    document.title = meta.title + " — Gabriel Vargas";
    titleEl.textContent = meta.title;
    dateEl.textContent = formatDate(meta.date);
    dateEl.setAttribute("datetime", meta.date);

    if (meta.tags && meta.tags.length) {
      const tags = document.getElementById("post-tags");
      meta.tags.forEach(t => tags.append(el("span", { class: "tag" }, t)));
    }

    // Markdown → HTML, sanitizado con DOMPurify antes de insertarlo
    body.innerHTML = DOMPurify.sanitize(marked.parse(md));
    body.querySelectorAll("a[href^='http']").forEach(a => { a.target = "_blank"; a.rel = "noopener"; });
  } catch (err) {
    console.warn(err);
    titleEl.textContent = "No se pudo cargar la entrada";
  }
}

renderBlogList();
renderPost();
