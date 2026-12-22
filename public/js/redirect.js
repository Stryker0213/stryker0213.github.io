// Enlaces antiguos: /post.html?slug=mi-entrada → /blog/mi-entrada/
const slug = new URLSearchParams(location.search).get("slug") || "";
location.replace(/^[a-z0-9-]+$/.test(slug) ? `/blog/${slug}/` : "/blog/");
