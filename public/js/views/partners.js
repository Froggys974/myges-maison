import { api } from "../core/api.js";
import { card, empty, pageHeader } from "../ui/components.js";
import { fragment, h } from "../ui/dom.js";
import { icon } from "../ui/icons.js";
import { sanitizeHtml } from "../ui/sanitize.js";

export default async function partnersView() {
  const partners = await api.partners();
  return fragment(
    pageHeader("Partenaires", { subtitle: "Offres et services partenaires du réseau" }),
    partners.length
      ? h("div", { class: "partner-grid" }, partners.map(partnerCard))
      : card(null, empty("Aucun partenaire", "gift")),
  );
}

function partnerCard(p) {
  const body = p.html ? h("div", { class: "partner-body article-body" }, sanitizeHtml(p.html)) : null;
  const toggle = body
    ? h("button", { class: "btn btn-sm btn-ghost", onClick: (e) => {
        const open = body.classList.toggle("open");
        e.currentTarget.textContent = open ? "Réduire" : "Lire la suite";
      } }, "Lire la suite")
    : null;
  return h("section", { class: "card partner" },
    p.imageUrl
      ? h("div", { class: "partner-logo" },
          // Logos hébergés sur www.myges.fr : on masque le bloc si l'image ne charge pas (site en panne).
          h("img", { src: p.imageUrl, alt: "", loading: "lazy", referrerpolicy: "no-referrer", onError: (e) => e.currentTarget.parentElement?.remove() }))
      : null,
    h("h2", { style: { "font-size": "16px" } }, p.name),
    body,
    h("div", { style: { display: "flex", gap: "8px" } },
      toggle,
      p.url ? h("a", { class: "btn btn-sm", href: p.url, target: "_blank", rel: "noopener noreferrer" }, "Voir l'offre", icon("external", { size: 14 })) : null));
}
