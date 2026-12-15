// Client de l'API du backend. Petit cache mémoire pour les lectures (navigation fluide).

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const CACHE_TTL_MS = 2 * 60_000;
const cache = new Map(); // path -> { at, promise }
const unauthorizedListeners = new Set();

export const onUnauthorized = (fn) => unauthorizedListeners.add(fn);

async function request(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      credentials: "same-origin",
      headers: body ? { "Content-Type": "application/json" } : { Accept: "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Serveur local injoignable");
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== "/session") {
    clearCache();
    unauthorizedListeners.forEach((fn) => fn());
  }
  if (!res.ok) throw new ApiError(res.status, data.error ?? `Erreur ${res.status}`);
  return data;
}

function cached(path) {
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.promise;
  const promise = request(path).catch((err) => {
    cache.delete(path);
    throw err;
  });
  cache.set(path, { at: Date.now(), promise });
  return promise;
}

export const clearCache = () => cache.clear();

export const api = {
  // Session
  login: (username, password) => request("/session", { method: "POST", body: { username, password } }),
  logout: () => request("/session", { method: "DELETE" }).finally(clearCache),
  session: () => request("/session"),

  // Vue d'ensemble
  dashboard: () => cached("/dashboard"),
  profile: () => cached("/profile"),
  years: () => cached("/years"),

  // Planning
  schedule: (from, to) => cached(`/schedule?from=${from}&to=${to}`),

  // Scolarité
  grades: (year) => cached(`/years/${year}/grades`),
  absences: (year) => cached(`/years/${year}/absences`),
  courses: (year) => cached(`/years/${year}/courses`),
  teachers: (year) => cached(`/years/${year}/teachers`),
  classes: (year) => cached(`/years/${year}/classes`),
  projects: (year) => cached(`/years/${year}/projects`),
  course: (id) => cached(`/courses/${id}`),
  classmates: (classId) => cached(`/classes/${classId}/students`),
  project: (id) => cached(`/projects/${id}`),
  projectFileUrl: (projectId, fileId) => `/api/projects/${projectId}/files/${fileId}`,
  deadlines: () => cached("/deadlines"),

  // Vie étudiante
  news: (page) => cached(`/news?page=${page}`),
  article: (id) => cached(`/news/${id}`),
  banners: () => cached("/banners"),
  partners: () => cached("/partners"),
};
