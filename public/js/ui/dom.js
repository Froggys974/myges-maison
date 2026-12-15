// Construction du DOM sans innerHTML : tout texte est inséré comme nœud texte (pas d'injection possible).

const URL_PROTOCOLS = new Set(["http:", "https:", "mailto:", "tel:"]);

/** Neutralise les URL dangereuses (javascript:, data:…). Les liens internes "#/..." sont conservés. */
export function safeUrl(value) {
  if (typeof value !== "string") return "#";
  if (value.startsWith("#/") || value.startsWith("/api/")) return value;
  try {
    const url = new URL(value, location.origin);
    return URL_PROTOCOLS.has(url.protocol) ? url.href : "#";
  } catch {
    return "#";
  }
}

/**
 * h("a", { class: "x", href: "#/", onClick: fn }, "texte", autreNoeud)
 * - class : chaîne ou tableau (valeurs falsy ignorées)
 * - style : objet { "propriété-css": valeur } appliqué via CSSOM (compatible CSP)
 * - on* : écouteurs d'événements
 */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "class") el.className = Array.isArray(value) ? value.filter(Boolean).join(" ") : value;
    else if (key === "style") for (const [p, v] of Object.entries(value)) el.style.setProperty(p, String(v));
    else if (key === "dataset") Object.assign(el.dataset, value);
    else if (key.startsWith("on") && typeof value === "function") el.addEventListener(key.slice(2).toLowerCase(), value);
    else if (key === "href" || key === "src") el.setAttribute(key, safeUrl(value));
    else el.setAttribute(key, value === true ? "" : String(value));
  }
  append(el, children);
  return el;
}

export function append(parent, children) {
  for (const child of [children].flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    parent.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return parent;
}

export function replace(parent, ...children) {
  parent.replaceChildren();
  return append(parent, children);
}

export const fragment = (...children) => append(document.createDocumentFragment(), children);
