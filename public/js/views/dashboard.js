import { api } from "../core/api.js";
import { badge, card, empty, gradeTone, pageHeader, stat, statGrid } from "../ui/components.js";
import { fragment, h } from "../ui/dom.js";
import { fmt, sameDay } from "../ui/format.js";
import { icon } from "../ui/icons.js";
import { eventItem } from "./planning.js";

export default async function dashboardView() {
  const data = await api.dashboard();
  const now = new Date();
  const name = data.profile?.firstName ?? "";
  const nextToday = data.today.find((e) => new Date(e.end) > now);

  return fragment(
    pageHeader(`Bonjour${name ? ` ${name}` : ""} 👋`, { subtitle: capitalize(fmt.dateLong(now)) }),

    data.warnings.length
      ? h("div", { class: "notice" }, icon("alert", { size: 16 }), `Données partiellement indisponibles : ${data.warnings.join(", ")}.`)
      : null,

    statGrid(
      stat("Moyenne générale", fmt.grade(data.stats.average), {
        iconName: "chart", tone: gradeTone(data.stats.average), hint: data.year ? `Année ${data.year}-${data.year + 1}` : null,
      }),
      stat("Cours aujourd'hui", String(data.today.length), {
        iconName: "calendar", hint: nextToday ? `Prochain : ${fmt.time(nextToday.start)}` : "Journée terminée",
      }),
      stat("Rendus à venir", String(data.deadlines.length), {
        iconName: "flag", tone: data.deadlines.some((d) => isSoon(d.deadline, 3)) ? "bad" : null,
        hint: data.deadlines[0] ? fmt.relative(data.deadlines[0].deadline) : null,
      }),
      stat("Absences non justifiées", String(data.stats.unjustifiedAbsences ?? "—"), {
        iconName: "clock", tone: data.stats.unjustifiedAbsences ? "bad" : "good",
        hint: data.stats.lates ? fmt.plural(data.stats.lates, "retard") : null,
      }),
    ),

    h("div", { class: "grid-2" },
      card("Aujourd'hui",
        data.today.length
          ? h("div", { class: "timeline" }, data.today.map((e) => eventItem(e, { now })))
          : empty("Aucun cours aujourd'hui"),
        { action: h("a", { class: "link", href: "#/planning" }, "Planning", icon("right", { size: 14 })) }),

      card("Prochains rendus",
        data.deadlines.length
          ? h("ul", { class: "deadline-list" }, data.deadlines.map(deadlineItem))
          : empty("Aucun rendu en attente"),
        { action: h("a", { class: "link", href: "#/projets" }, "Projets", icon("right", { size: 14 })) }),
    ),

    card("Cette semaine",
      data.upcoming.length ? upcomingByDay(data.upcoming) : empty("Rien de prévu dans les prochains jours")),

    data.banners.length
      ? card("À la une", h("div", { class: "banner-grid" }, data.banners.map(bannerItem)))
      : null,
  );
}

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const isSoon = (iso, days) => iso && new Date(iso).getTime() - Date.now() < days * 86_400_000;

export function deadlineItem(d) {
  const soon = isSoon(d.deadline, 3);
  return h("li", { class: "deadline" },
    h("a", { href: `#/projets/${d.projectId}` },
      h("div", { class: "deadline-main" },
        h("strong", null, d.projectName),
        h("span", { class: "muted" }, `${d.type}${d.course ? ` · ${d.course}` : ""}`)),
      h("div", { class: ["deadline-when", soon && "soon"] },
        h("span", null, fmt.relative(d.deadline)),
        h("small", null, fmt.dateTime(d.deadline)))));
}

function upcomingByDay(events) {
  const days = [];
  for (const e of events) {
    const last = days.at(-1);
    if (last && sameDay(last.date, e.start)) last.events.push(e);
    else days.push({ date: e.start, events: [e] });
  }
  return h("div", { class: "upcoming" },
    days.map(({ date, events: evs }) =>
      h("div", { class: "upcoming-day" },
        h("h3", null, capitalize(fmt.dayMonth(date))),
        evs.map((e) =>
          h("div", { class: "upcoming-item" },
            h("span", { class: "time" }, fmt.timeRange(e.start, e.end)),
            h("span", { class: ["dot", `kind-${e.kind}`] }),
            h("span", { class: "title" }, e.title),
            e.kind !== "course" ? badge(e.kindLabel, e.kind) : null)))));
}

function bannerItem(b) {
  const content = [
    b.imageUrl ? h("img", { src: b.imageUrl, alt: "", loading: "lazy", referrerpolicy: "no-referrer" }) : null,
    h("div", { class: "banner-text" }, h("strong", null, b.title), b.end ? h("small", { class: "muted" }, `Jusqu'au ${fmt.date(b.end)}`) : null),
  ];
  return b.url
    ? h("a", { class: "banner", href: b.url, target: "_blank", rel: "noopener noreferrer" }, content)
    : h("div", { class: "banner" }, content);
}
