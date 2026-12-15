import { api } from "../core/api.js";
import { setQuery } from "../core/router.js";
import { avatar, card, chips, empty, loadInto, pageHeader, searchBox } from "../ui/components.js";
import { fragment, h } from "../ui/dom.js";
import { fmt, normalize } from "../ui/format.js";
import { icon } from "../ui/icons.js";

export default async function classmatesView({ query, store }) {
  const year = store.get().year;
  const classes = await api.classes(year);
  if (!classes.length) return fragment(pageHeader("Ma classe"), card(null, empty("Aucune classe pour cette année", "users")));

  const selectedId = Number(query.get("classe")) || classes[0].id;
  const current = classes.find((c) => c.id === selectedId) ?? classes[0];
  const me = store.get().profile?.id;

  const container = h("div");
  loadInto(container, () => api.classmates(current.id), (students) => {
    const grid = h("div", { class: "people-grid" });
    const renderGrid = (term = "") => {
      const t = normalize(term);
      const items = students
        .filter((s) => !t || normalize(`${s.firstName} ${s.lastName}`).includes(t))
        .sort((a, b) => a.lastName.localeCompare(b.lastName, "fr"));
      grid.replaceChildren(...(items.length ? items.map((s) => studentCard(s, me)) : [empty("Personne ne correspond")]));
    };
    renderGrid();
    return fragment(
      h("div", { class: "toolbar" },
        h("span", { class: "muted" }, `${fmt.plural(students.length, "étudiant")} · ${current.promotion || current.school}`),
        searchBox("Rechercher un étudiant…", renderGrid)),
      grid);
  });

  return fragment(
    pageHeader("Ma classe", { subtitle: `Année ${year}-${year + 1}` }),
    chips(classes.map((c) => ({ value: c.id, label: c.name })), current.id, (v) => setQuery({ classe: String(v) })),
    container,
  );
}

function studentCard(s, me) {
  const name = `${s.firstName} ${s.lastName}`.trim();
  return h("div", { class: "person", style: s.id === me ? { "border-color": "var(--accent)" } : {} },
    avatar(name, s.photoUrl, 48),
    h("div", { class: "person-info" },
      h("strong", null, name, s.id === me ? " (moi)" : ""),
      s.email ? h("a", { href: `mailto:${s.email}` }, icon("mail", { size: 12 }), " ", s.email) : null));
}
