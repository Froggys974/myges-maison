// Nettoyage du HTML distant (actualités, partenaires) par liste blanche.
// Le HTML est analysé dans un document inerte (DOMParser : aucun script exécuté, aucune ressource chargée),
// puis chaque nœud autorisé est RECRÉÉ avec uniquement des attributs sûrs. Rien n'est copié tel quel.

const ALLOWED_TAGS = new Set([
  "P", "BR", "B", "STRONG", "I", "EM", "U", "S", "SMALL", "SUB", "SUP", "A", "UL", "OL", "LI",
  "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "IMG", "SPAN", "DIV", "HR", "CODE", "PRE",
  "TABLE", "THEAD", "TBODY", "TR", "TD", "TH", "FIGURE", "FIGCAPTION",
]);

// Balises supprimées avec tout leur contenu.
const DROPPED_TAGS = new Set([
  "SCRIPT", "STYLE", "IFRAME", "FRAME", "FRAMESET", "OBJECT", "EMBED", "APPLET", "FORM", "INPUT",
  "BUTTON", "TEXTAREA", "SELECT", "OPTION", "LINK", "META", "BASE", "SVG", "MATH", "TEMPLATE", "NOSCRIPT",
  "AUDIO", "VIDEO", "SOURCE", "TRACK", "CANVAS", "DIALOG",
]);

const MAX_DEPTH = 40;

function httpUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value.trim(), "https://base.invalid/");
    if (url.hostname === "base.invalid") return null; // URL relative : on n'en veut pas
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function clean(node, depth) {
  if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.data);
  if (node.nodeType !== Node.ELEMENT_NODE || depth > MAX_DEPTH) return null;

  const tag = node.tagName.toUpperCase();
  if (DROPPED_TAGS.has(tag)) return null;

  const children = [...node.childNodes].map((c) => clean(c, depth + 1)).filter(Boolean);
  if (!ALLOWED_TAGS.has(tag)) {
    // Balise inconnue : on garde seulement son contenu nettoyé.
    const frag = document.createDocumentFragment();
    frag.append(...children);
    return frag;
  }

  const el = document.createElement(tag.toLowerCase());
  if (tag === "A") {
    const href = httpUrl(node.getAttribute("href"));
    if (href) {
      el.href = href;
      el.target = "_blank";
      el.rel = "noopener noreferrer nofollow";
    }
  } else if (tag === "IMG") {
    const src = httpUrl(node.getAttribute("src"));
    if (!src || !src.startsWith("https:")) return null;
    el.src = src;
    el.alt = node.getAttribute("alt") ?? "";
    el.loading = "lazy";
    el.referrerPolicy = "no-referrer";
  } else if (tag === "TD" || tag === "TH") {
    for (const attr of ["colspan", "rowspan"]) {
      const v = node.getAttribute(attr);
      if (v && /^\d{1,2}$/.test(v)) el.setAttribute(attr, v);
    }
  }
  el.append(...children);
  return el;
}

/** Retourne un DocumentFragment sûr à insérer dans la page. */
export function sanitizeHtml(html) {
  const out = document.createDocumentFragment();
  if (typeof html !== "string" || !html) return out;
  const doc = new DOMParser().parseFromString(html, "text/html");
  for (const node of [...doc.body.childNodes]) {
    const cleaned = clean(node, 0);
    if (cleaned) out.append(cleaned);
  }
  return out;
}

/** Texte brut (pour les extraits). */
export function htmlToText(html, max = 220) {
  if (typeof html !== "string") return "";
  const text = (new DOMParser().parseFromString(html, "text/html").body.textContent ?? "").replace(/\s+/g, " ").trim();
  return text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;
}
