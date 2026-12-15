import { api } from "../core/api.js";
import { setQuery } from "../core/router.js";
import { badge, card, chips, empty, gradePill, gradeTone, pageHeader, stat, statGrid } from "../ui/components.js";
import { fragment, h } from "../ui/dom.js";
import { fmt } from "../ui/format.js";

export default async function gradesView({ query, store }) {
  const year = store.get().year;
  const report = await api.grades(year);
  const selected = query.get("semestre") ?? "all";
  const semesters = report.semesters.filter((s) => selected === "all" || String(s.semester.id) === selected);

  const graded = report.courses.filter((c) => c.average !== null);
  const best = graded.reduce((m, c) => (m === null || c.average > m.average ? c : m), null);
  const ects = report.semesters.reduce((a, s) => a + s.ects, 0);

  return fragment(
    pageHeader("Notes", { subtitle: `Année ${year}-${year + 1} · moyenne pondérée par les coefficients (indicative)` }),

    statGrid(
      stat("Moyenne générale", fmt.grade(report.average), { iconName: "chart", tone: gradeTone(report.average) }),
      stat("ECTS validés", fmt.number(ects), { iconName: "check", hint: "Matières ≥ 10/20" }),
      stat("Matières notées", `${graded.length}/${report.courses.length}`, { iconName: "book" }),
      stat("Meilleure moyenne", best ? fmt.grade(best.average) : "—", { iconName: "flag", hint: best?.course }),
    ),

    chips(
      [{ value: "all", label: "Tous" }, ...report.semesters.map((s) => ({ value: String(s.semester.id), label: s.semester.name }))],
      selected,
      (v) => setQuery({ semestre: v === "all" ? null : v }),
    ),

    report.courses.length === 0
      ? h("div", { class: "card" }, empty("Aucune note pour cette année", "chart"))
      : semesters.map((s) =>
          card(
            s.semester.name,
            gradesTable(report.courses.filter((c) => c.semester.id === s.semester.id)),
            {
              action: h("div", { class: "card-meta" },
                h("span", { class: "muted" }, `${s.gradedCourses}/${s.totalCourses} notées · ${fmt.number(s.ects)} ECTS`),
                gradePill(s.average, fmt.grade)),
            },
          )),
  );
}

function gradesTable(courses) {
  return h("div", { class: "table-wrap" },
    h("table", { class: "table" },
      h("thead", null, h("tr", null,
        h("th", null, "Matière"),
        h("th", { class: "num" }, "Coef"),
        h("th", { class: "num" }, "ECTS"),
        h("th", null, "Contrôle continu"),
        h("th", { class: "num" }, "Examen"),
        h("th", { class: "num" }, "Moyenne"),
        h("th", null, "Abs./Ret."))),
      h("tbody", null, courses.map((c) =>
        h("tr", { class: c.average === null ? "row-muted" : null },
          h("td", null,
            h("div", { class: "cell-title" }, c.course, c.letter && c.average !== null ? badge(c.letter, gradeTone(c.average)) : null),
            c.teacher ? h("div", { class: "muted small" }, c.teacher) : null),
          h("td", { class: "num" }, fmt.number(c.coefficient)),
          h("td", { class: "num" }, fmt.number(c.ects)),
          h("td", null,
            c.continuousAssessment.length
              ? h("div", { class: "grade-chips" }, c.continuousAssessment.map((g) => h("span", { class: ["grade-chip", `tone-${gradeTone(g)}`] }, fmt.grade(g))))
              : h("span", { class: "muted" }, "—")),
          h("td", { class: "num" }, fmt.grade(c.exam)),
          h("td", { class: "num" }, c.average !== null ? gradePill(c.average, fmt.grade) : h("span", { class: "muted" }, "—"),
            c.bonus ? h("div", { class: "muted small" }, `bonus +${fmt.number(c.bonus)}`) : null),
          h("td", null, c.absences || c.lates
            ? h("span", { class: c.absences ? "text-bad" : null }, `${c.absences} / ${c.lates}`)
            : h("span", { class: "muted" }, "—")))))));
}
