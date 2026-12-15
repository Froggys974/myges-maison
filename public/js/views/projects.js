import { api } from "../core/api.js";
import { setQuery } from "../core/router.js";
import { card, chips, empty, pageHeader, searchBox } from "../ui/components.js";
import { fragment, h } from "../ui/dom.js";
import { fmt, normalize } from "../ui/format.js";
import { icon } from "../ui/icons.js";
import { deadlineItem } from "./dashboard.js";

export default async function projectsView({ query, store }) {
  const year = store.get().year;
  const [projects, deadlines] = await Promise.all([api.projects(year), api.deadlines().catch(() => [])]);
  const filter = query.get("filtre") ?? "all";
  const now = new Date().toISOString();

  const withNext = projects.map((p) => ({ ...p, next: p.steps.find((s) => s.deadline && s.deadline >= now) ?? null }));
  const counts = { all: withNext.length, active: withNext.filter((p) => p.next).length };
  const visible = withNext
    .filter((p) => filter === "all" || p.next)
    .sort((a, b) => (a.next?.deadline ?? "9999").localeCompare(b.next?.deadline ?? "9999"));

  const grid = h("div", { class: "project-grid" });
  const renderGrid = (term = "") => {
    const t = normalize(term);
    const items = visible.filter((p) => !t || normalize(`${p.name} ${p.course} ${p.author}`).includes(t));
    grid.replaceChildren(...(items.length ? items.map(projectCard) : [empty("Aucun projet")]));
  };
  renderGrid();

  return fragment(
    pageHeader("Projets", { subtitle: `Année ${year}-${year + 1} · ${fmt.plural(projects.length, "projet")}` }),
    deadlines.length ? card("Prochains rendus", h("ul", { class: "deadline-list" }, deadlines.map(deadlineItem))) : null,
    h("div", { class: "toolbar" },
      chips([
        { value: "all", label: "Tous", count: counts.all },
        { value: "active", label: "Avec échéance à venir", count: counts.active },
      ], filter, (v) => setQuery({ filtre: v === "all" ? null : v })),
      searchBox("Rechercher un projet…", renderGrid)),
    grid,
  );
}

function projectCard(p) {
  const soon = p.next && new Date(p.next.deadline).getTime() - Date.now() < 3 * 86_400_000;
  const size = p.format.groupSize;
  return h("a", { class: "project-card", href: `#/projets/${p.id}` },
    h("div", null,
      h("h3", null, p.name),
      h("div", { class: "muted small" }, p.course)),
    h("div", { class: "meta" },
      h("span", null, icon("users", { size: 14 }), size.min === size.max ? `${size.max ?? "?"} pers.` : `${size.min ?? "?"}–${size.max ?? "?"} pers.`),
      h("span", null, icon("flag", { size: 14 }), fmt.plural(p.steps.length, "étape")),
      p.files.length ? h("span", null, icon("file", { size: 14 }), fmt.plural(p.files.length, "document")) : null,
      p.author ? h("span", null, icon("teacher", { size: 14 }), p.author) : null),
    p.next
      ? h("div", { class: ["next-step", soon && "soon"] },
          h("span", null, p.next.type),
          h("strong", null, `${fmt.relative(p.next.deadline)} · ${fmt.dateTime(p.next.deadline)}`))
      : h("div", { class: "next-step" }, h("span", { class: "muted" }, "Aucune échéance à venir")));
}
