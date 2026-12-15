import { api } from "../core/api.js";
import { setQuery } from "../core/router.js";
import { card, empty, pageHeader } from "../ui/components.js";
import { fragment, h } from "../ui/dom.js";
import { fmt } from "../ui/format.js";
import { icon } from "../ui/icons.js";
import { htmlToText } from "../ui/sanitize.js";

export default async function newsView({ query }) {
  const page = Math.max(0, Number(query.get("page")) || 0);
  const [news, banners] = await Promise.all([api.news(page), page === 0 ? api.banners().catch(() => []) : []]);

  return fragment(
    pageHeader("Actualités", { subtitle: `${fmt.plural(news.totalItems, "article")}` }),

    banners.length
      ? card("À la une", h("div", { class: "banner-grid" }, banners.map((b) =>
          h(b.url ? "a" : "div", { class: "banner", ...(b.url ? { href: b.url, target: "_blank", rel: "noopener noreferrer" } : {}) },
            b.imageUrl ? h("img", { src: b.imageUrl, alt: "", loading: "lazy", referrerpolicy: "no-referrer" }) : null,
            h("div", { class: "banner-text" }, h("strong", null, b.title), b.description ? h("small", { class: "muted" }, b.description) : null)))))
      : null,

    news.items.length
      ? h("div", { class: "news-list" }, news.items.map((n) =>
          h("a", { class: "news-item", href: `#/actus/${n.id}` },
            n.imageUrl ? h("img", { src: n.imageUrl, alt: "", loading: "lazy", referrerpolicy: "no-referrer" }) : null,
            h("div", null,
              h("h3", null, n.title),
              h("p", null, n.summary ?? htmlToText(n.html)),
              h("small", null, [n.author, fmt.date(n.publishedAt)].filter(Boolean).join(" · "))))))
      : card(null, empty("Aucune actualité", "news")),

    news.totalPages > 1
      ? h("nav", { class: "pager", "aria-label": "Pagination" },
          h("button", { class: "btn", disabled: page === 0, onClick: () => setQuery({ page: page - 1 || null }) }, icon("left", { size: 16 }), "Précédent"),
          h("span", { class: "muted" }, `Page ${page + 1} / ${news.totalPages}`),
          h("button", { class: "btn", disabled: page + 1 >= news.totalPages, onClick: () => setQuery({ page: page + 1 }) }, "Suivant", icon("right", { size: 16 })))
      : null,
  );
}
