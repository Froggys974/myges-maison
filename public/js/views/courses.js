import { api } from "../core/api.js";
import { setQuery } from "../core/router.js";
import { badge, card, chips, definitionList, empty, loadInto, openModal, pageHeader, searchBox } from "../ui/components.js";
import { fragment, h } from "../ui/dom.js";
import { addDays, fmt, isoDay, normalize } from "../ui/format.js";
import { eventItem } from "./planning.js";

export default async function coursesView({ query, store }) {
  const year = store.get().year;
  const courses = await api.courses(year);
  const semesters = [...new Map(courses.map((c) => [c.semester.id, c.semester])).values()]
    .sort((a, b) => a.name.localeCompare(b.name, "fr", { numeric: true }));
  const selected = query.get("semestre") ?? "all";

  const body = h("div");
  const renderTable = (term = "") => {
    const t = normalize(term);
    const items = courses
      .filter((c) => selected === "all" || String(c.semester.id) === selected)
      .filter((c) => !t || normalize(`${c.name} ${c.teacher} ${c.group}`).includes(t))
      .sort((a, b) => a.semester.name.localeCompare(b.semester.name, "fr", { numeric: true }) || a.name.localeCompare(b.name, "fr"));
    body.replaceChildren(items.length ? table(items) : empty("Aucun cours", "book"));
  };
  renderTable();

  return fragment(
    pageHeader("Cours", { subtitle: `Année ${year}-${year + 1} · ${fmt.plural(courses.length, "cours", "cours")}` }),
    h("div", { class: "toolbar" },
      chips(
        [{ value: "all", label: "Tous", count: courses.length },
          ...semesters.map((s) => ({ value: String(s.id), label: s.name, count: courses.filter((c) => c.semester.id === s.id).length }))],
        selected, (v) => setQuery({ semestre: v === "all" ? null : v })),
      searchBox("Rechercher un cours, un intervenant…", renderTable)),
    card(null, body),
  );
}

function table(items) {
  return h("div", { class: "table-wrap" },
    h("table", { class: "table" },
      h("thead", null, h("tr", null,
        h("th", null, "Cours"), h("th", null, "Intervenant"), h("th", null, "Semestre"),
        h("th", { class: "num" }, "Élèves"), h("th", { class: "num" }, "Coef"), h("th", { class: "num" }, "ECTS"))),
      h("tbody", null, items.map((c) =>
        h("tr", { class: "clickable", tabindex: "0", onClick: () => showCourse(c), onKeydown: (e) => e.key === "Enter" && showCourse(c) },
          h("td", null, h("div", { class: "cell-title" }, c.name), c.group ? h("div", { class: "muted small" }, c.group) : null),
          h("td", null, c.teacher ?? "—"),
          h("td", { class: "muted" }, c.semester.name),
          h("td", { class: "num" }, fmt.number(c.studentCount)),
          h("td", { class: "num" }, fmt.number(c.coefficient)),
          h("td", { class: "num" }, fmt.number(c.ects)))))));
}

function showCourse(c) {
  const sessions = h("div");
  openModal(c.name, fragment(
    definitionList([
      ["Intervenant", c.teacher],
      ["Semestre", c.semester.name],
      ["Groupe", c.group],
      ["Élèves", c.studentCount !== null ? String(c.studentCount) : null],
      ["Coefficient", c.coefficient !== null ? fmt.number(c.coefficient) : null],
      ["ECTS", c.ects !== null ? fmt.number(c.ects) : null],
      ["Notes", c.hasGrades ? badge("Disponibles", "good") : null],
    ]),
    h("h3", { class: "small muted" }, "Prochaines séances (4 semaines)"),
    sessions,
  ));
  const today = new Date();
  loadInto(sessions,
    async () => {
      const [detail, events] = await Promise.all([
        api.course(c.id).catch(() => null),
        api.schedule(isoDay(today), isoDay(addDays(today, 28))),
      ]);
      return { detail, events: events.filter((e) => e.courseId === c.id) };
    },
    ({ detail, events }) => fragment(
      detail?.promotion ? h("p", { class: "muted small" }, `Promotion : ${detail.promotion}`) : null,
      events.length ? h("div", { class: "timeline" }, events.map((e) => eventItem(e))) : empty("Aucune séance prévue", "calendar")));
}
