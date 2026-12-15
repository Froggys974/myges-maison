import { api } from "../core/api.js";
import { card, empty, pageHeader } from "../ui/components.js";
import { fragment, h } from "../ui/dom.js";
import { fmt } from "../ui/format.js";
import { sanitizeHtml } from "../ui/sanitize.js";

export default async function articleView({ params }) {
  const a = await api.article(params.id);
  return fragment(
    pageHeader(a.title, {
      subtitle: [a.author, fmt.dateLong(a.publishedAt)].filter(Boolean).join(" · "),
      back: { href: "#/actus", label: "Actualités" },
    }),
    card(null,
      a.html
        ? h("article", { class: "article article-body" }, sanitizeHtml(a.html))
        : a.summary ? h("p", null, a.summary) : empty("Article vide", "news")),
  );
}
