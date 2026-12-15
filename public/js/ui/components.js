// Composants d'interface réutilisables.
import { h } from "./dom.js";
import { icon } from "./icons.js";

export const pageHeader = (title, { subtitle, actions = [], back } = {}) =>
  h("header", { class: "page-header" },
    h("div", null,
      back ? h("a", { class: "back-link", href: back.href }, icon("left", { size: 16 }), back.label) : null,
      h("h1", null, title),
      subtitle ? h("p", { class: "muted" }, subtitle) : null),
    actions.length ? h("div", { class: "page-actions" }, actions) : null);

export const card = (title, body, { action, className } = {}) =>
  h("section", { class: ["card", className] },
    title ? h("div", { class: "card-head" }, h("h2", null, title), action ?? null) : null,
    body);

export const badge = (text, tone = "neutral") => h("span", { class: ["badge", `badge-${tone}`] }, text);

export const stat = (label, value, { hint, tone, iconName } = {}) =>
  h("div", { class: ["stat", tone && `stat-${tone}`] },
    iconName ? h("div", { class: "stat-icon" }, icon(iconName, { size: 20 })) : null,
    h("div", null,
      h("div", { class: "stat-value" }, value),
      h("div", { class: "stat-label" }, label),
      hint ? h("div", { class: "stat-hint" }, hint) : null));

export const statGrid = (...stats) => h("div", { class: "stat-grid" }, stats);

export const empty = (text, iconName = "check") =>
  h("div", { class: "empty" }, icon(iconName, { size: 28 }), h("p", null, text));

export const errorBox = (err, retry) =>
  h("div", { class: "error-box", role: "alert" },
    icon("alert", { size: 22 }),
    h("div", null,
      h("strong", null, "Impossible de charger ces données"),
      h("p", null, err?.message ?? String(err))),
    retry ? h("button", { class: "btn", onClick: retry }, "Réessayer") : null);

export const skeleton = (rows = 4) =>
  h("div", { class: "skeleton-wrap", "aria-busy": "true", "aria-label": "Chargement" },
    Array.from({ length: rows }, (_, i) => h("div", { class: "skeleton", style: { width: `${90 - (i % 3) * 15}%` } })));

export function avatar(name, photoUrl, size = 40) {
  const initials = (name ?? "?").split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join("").toUpperCase();
  const box = h("div", { class: "avatar", style: { width: `${size}px`, height: `${size}px`, "font-size": `${size * 0.38}px` } }, initials);
  if (photoUrl) {
    const img = h("img", { src: photoUrl, alt: "", loading: "lazy", referrerpolicy: "no-referrer" });
    img.addEventListener("error", () => img.remove());
    box.append(img);
  }
  return box;
}

/** Couleur d'une note sur 20. */
export const gradeTone = (n) => (typeof n !== "number" || n < 0 || n > 20 ? "neutral" : n >= 14 ? "good" : n >= 10 ? "ok" : "bad");

export const gradePill = (n, format) => h("span", { class: ["grade-pill", `tone-${gradeTone(n)}`] }, format(n));

/** Groupe de puces de filtre. */
export function chips(options, value, onChange) {
  return h("div", { class: "chips", role: "tablist" },
    options.map((o) =>
      h("button", {
        class: ["chip", o.value === value && "active"],
        role: "tab",
        "aria-selected": String(o.value === value),
        onClick: () => onChange(o.value),
      }, o.label, o.count !== undefined ? h("span", { class: "chip-count" }, o.count) : null)));
}

export function searchBox(placeholder, onInput, value = "") {
  const input = h("input", { type: "search", placeholder, value, "aria-label": placeholder });
  input.addEventListener("input", () => onInput(input.value));
  return h("label", { class: "search" }, icon("search", { size: 16 }), input);
}

/** Boîte de dialogue modale accessible (Échap, clic extérieur, focus). */
export function openModal(title, content) {
  const previous = document.activeElement;
  const close = () => {
    dialog.close();
    dialog.remove();
    previous?.focus?.();
  };
  const dialog = h("dialog", { class: "modal", "aria-label": title },
    h("div", { class: "modal-head" },
      h("h2", null, title),
      h("button", { class: "icon-btn", "aria-label": "Fermer", onClick: close }, icon("close"))),
    h("div", { class: "modal-body" }, content));
  dialog.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
  dialog.addEventListener("click", (e) => { if (e.target === dialog) close(); });
  document.body.append(dialog);
  dialog.showModal();
  return { close, body: dialog.querySelector(".modal-body") };
}

export const definitionList = (rows) =>
  h("dl", { class: "dl" },
    rows.filter(([, v]) => v !== null && v !== undefined && v !== "").map(([k, v]) => [h("dt", null, k), h("dd", null, v)]));

/** Exécute un chargement asynchrone et remplit un conteneur (squelette -> contenu | erreur). */
export async function loadInto(container, loader, render) {
  const run = async () => {
    container.replaceChildren(skeleton(3));
    try {
      container.replaceChildren(render(await loader()));
    } catch (err) {
      container.replaceChildren(errorBox(err, run));
    }
  };
  await run();
  return container;
}
