// Routeur à base de hash (#/planning?week=2026-12-14).

const routes = [];

export function route(pattern, view) {
  const keys = [];
  const re = new RegExp(
    `^${pattern.replace(/\//g, "\\/").replace(/:(\w+)/g, (_, k) => (keys.push(k), "([^/]+)"))}\\/?$`,
  );
  routes.push({ pattern, re, keys, view });
}

export const currentPath = () => location.hash.slice(1) || "/";

export function navigate(path, { replace = false } = {}) {
  const target = `#${path}`;
  if (replace) history.replaceState(null, "", target);
  else location.hash = target;
  if (replace || location.hash === target) window.dispatchEvent(new HashChangeEvent("hashchange"));
}

/** Met à jour la query string sans recharger la vue (ex. changement de semaine). */
export function setQuery(params) {
  const [path, qs] = currentPath().split("?");
  const query = new URLSearchParams(qs);
  for (const [k, v] of Object.entries(params)) (v === null ? query.delete(k) : query.set(k, v));
  const s = query.toString();
  navigate(s ? `${path}?${s}` : path);
}

export function resolve() {
  const [path, qs] = currentPath().split("?");
  for (const r of routes) {
    const m = r.re.exec(path);
    if (!m) continue;
    const params = {};
    r.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
    return { pattern: r.pattern, view: r.view, params, query: new URLSearchParams(qs), path };
  }
  return null;
}

export function startRouter(onRoute) {
  window.addEventListener("hashchange", () => onRoute(resolve()));
  onRoute(resolve());
}
