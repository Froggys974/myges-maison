// État global minimal (profil, années, année sélectionnée) avec abonnement.

const YEAR_KEY = "myges-lite:year";

const state = {
  profile: null,
  schools: [],
  years: [],
  year: null,
};

const listeners = new Set();

export const store = {
  get: () => state,
  set(patch) {
    Object.assign(state, patch);
    if ("year" in patch && patch.year !== null) localStorage.setItem(YEAR_KEY, String(patch.year));
    listeners.forEach((fn) => fn(state));
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  preferredYear(years) {
    const saved = Number(localStorage.getItem(YEAR_KEY));
    return years.includes(saved) ? saved : (years[0] ?? null);
  },
  reset() {
    Object.assign(state, { profile: null, schools: [], years: [], year: null });
  },
};
