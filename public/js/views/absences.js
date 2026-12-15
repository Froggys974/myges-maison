import { api } from "../core/api.js";
import { badge, card, empty, pageHeader, stat, statGrid } from "../ui/components.js";
import { fragment, h } from "../ui/dom.js";
import { fmt } from "../ui/format.js";

export default async function absencesView({ store }) {
  const year = store.get().year;
  const r = await api.absences(year);

  return fragment(
    pageHeader("Absences", { subtitle: `Année ${year}-${year + 1}` }),

    statGrid(
      stat("Absences", String(r.total), { iconName: "clock" }),
      stat("Non justifiées", String(r.unjustified), { iconName: "alert", tone: r.unjustified ? "bad" : "good" }),
      stat("Justifiées", String(r.justified), { iconName: "check", tone: "good" }),
      stat("Retards", String(r.lates), { iconName: "clock", hint: "Selon le relevé de notes" }),
    ),

    r.bySemester.length
      ? card("Par semestre", h("div", { class: "bars" }, r.bySemester.map((s) => {
          const max = Math.max(...r.bySemester.map((x) => x.total), 1);
          return h("div", { class: "bar-row" },
            h("span", { class: "bar-label" }, s.semester.name),
            h("div", { class: "bar-track" },
              h("div", { class: "bar bar-justified", style: { width: `${((s.total - s.unjustified) * 100) / max}%` } }),
              h("div", { class: "bar bar-unjustified", style: { width: `${(s.unjustified * 100) / max}%` } })),
            h("span", { class: "bar-value" }, `${s.total} (${s.unjustified} non just.)`));
        })))
      : null,

    card("Détail",
      r.items.length
        ? h("div", { class: "table-wrap" },
            h("table", { class: "table" },
              h("thead", null, h("tr", null, h("th", null, "Date"), h("th", null, "Heure"), h("th", null, "Cours"), h("th", null, "Semestre"), h("th", null, "Statut"))),
              h("tbody", null, r.items.map((a) =>
                h("tr", null,
                  h("td", null, fmt.dayMonth(a.date)),
                  h("td", null, fmt.time(a.date)),
                  h("td", null, a.course),
                  h("td", { class: "muted" }, a.semester.name),
                  h("td", null, a.justified ? badge("Justifiée", "good") : badge("Non justifiée", "bad")))))))
        : empty("Aucune absence 🎉")),
  );
}
