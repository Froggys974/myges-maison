import { api } from "../core/api.js";
import { setQuery } from "../core/router.js";
import { badge, definitionList, empty, openModal, pageHeader } from "../ui/components.js";
import { fragment, h } from "../ui/dom.js";
import { addDays, fmt, isoDay, isoWeekNumber, parseIsoDay, sameDay, startOfWeek } from "../ui/format.js";
import { icon } from "../ui/icons.js";
import { downloadIcs } from "../ui/ics.js";

const KINDS = [
  ["course", "Cours"],
  ["exam", "Examen"],
  ["defense", "Soutenance"],
  ["other", "Autre"],
];

export default async function planningView({ query }) {
  const monday = startOfWeek(parseIsoDay(query.get("week")) ?? new Date());
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const events = await api.schedule(isoDay(monday), isoDay(addDays(monday, 7)));

  // Samedi/dimanche affichés seulement s'ils contiennent quelque chose.
  const visibleDays = days.filter((d, i) => i < 5 || events.some((e) => sameDay(e.start, d)));
  const counts = Object.fromEntries(KINDS.map(([k]) => [k, events.filter((e) => e.kind === k).length]));
  const goto = (date) => setQuery({ week: isoDay(startOfWeek(date)) });

  return fragment(
    pageHeader("Planning", {
      subtitle: `Semaine ${isoWeekNumber(monday)} · du ${fmt.date(monday)} au ${fmt.date(addDays(monday, 6))}`,
      actions: [
        h("div", { class: "btn-group" },
          h("button", { class: "btn icon-btn", "aria-label": "Semaine précédente", onClick: () => goto(addDays(monday, -7)) }, icon("left")),
          h("button", { class: "btn", onClick: () => goto(new Date()) }, "Aujourd'hui"),
          h("button", { class: "btn icon-btn", "aria-label": "Semaine suivante", onClick: () => goto(addDays(monday, 7)) }, icon("right"))),
        h("input", {
          type: "date", class: "date-input", value: isoDay(monday), "aria-label": "Aller à la date",
          onChange: (e) => { const d = parseIsoDay(e.target.value); if (d) goto(d); },
        }),
        h("button", {
          class: "btn", disabled: events.length === 0,
          onClick: () => downloadIcs(events, `planning-semaine-${isoWeekNumber(monday)}.ics`),
        }, icon("download", { size: 16 }), "Exporter .ics"),
      ],
    }),

    h("div", { class: "legend" },
      KINDS.filter(([k]) => counts[k]).map(([k, label]) =>
        h("span", { class: "legend-item" }, h("span", { class: ["dot", `kind-${k}`] }), `${label} (${counts[k]})`))),

    events.length ? weekGrid(visibleDays, events) : h("div", { class: "card" }, empty("Aucun événement cette semaine", "calendar")),
  );
}

// ---------- Grille hebdomadaire ----------

function weekGrid(days, events) {
  const minutes = (iso) => { const d = new Date(iso); return d.getHours() * 60 + d.getMinutes(); };
  const startHour = Math.min(8, ...events.map((e) => Math.floor(minutes(e.start) / 60)));
  const endHour = Math.max(19, ...events.map((e) => Math.ceil(minutes(e.end) / 60)));
  const range = (endHour - startHour) * 60;
  const now = new Date();

  const hours = h("div", { class: "week-hours", "aria-hidden": "true" },
    Array.from({ length: endHour - startHour }, (_, i) =>
      h("div", { class: "hour", style: { top: `${(i * 60 * 100) / range}%` } }, `${startHour + i}h`)));

  const columns = days.map((day) => {
    const dayEvents = events.filter((e) => sameDay(e.start, day));
    const lanes = assignLanes(dayEvents);
    const isToday = sameDay(day, now);
    return h("div", { class: ["week-day", isToday && "today"] },
      h("div", { class: "week-day-head" },
        h("span", null, fmt.weekday(day).slice(0, 3)),
        h("strong", null, String(day.getDate()))),
      h("div", { class: "week-day-body", style: { "--hours": endHour - startHour } },
        isToday && minutes(now.toISOString()) > startHour * 60 && minutes(now.toISOString()) < endHour * 60
          ? h("div", { class: "now-line", style: { top: `${((minutes(now.toISOString()) - startHour * 60) * 100) / range}%` } })
          : null,
        dayEvents.length === 0 ? h("p", { class: "week-empty" }, "Rien de prévu") : null,
        dayEvents.map((e) => {
          const { lane, lanesCount } = lanes.get(e.id);
          const top = ((minutes(e.start) - startHour * 60) * 100) / range;
          const height = Math.max(((minutes(e.end) - minutes(e.start)) * 100) / range, 4);
          return h("button", {
            class: ["week-event", `kind-${e.kind}`],
            style: { top: `${top}%`, height: `${height}%`, left: `${(lane * 100) / lanesCount}%`, width: `${100 / lanesCount}%` },
            onClick: () => showEvent(e),
            title: `${e.title} — ${fmt.timeRange(e.start, e.end)}`,
          },
            h("span", { class: "ev-time" }, fmt.timeRange(e.start, e.end)),
            h("span", { class: "ev-title" }, e.title),
            e.rooms.length ? h("span", { class: "ev-room" }, e.rooms.map((r) => r.name).join(", ")) : null);
        })));
  });

  return h("div", { class: "week", style: { "--days": days.length } }, hours, columns);
}

/** Répartit les événements qui se chevauchent sur des colonnes. */
function assignLanes(events) {
  const result = new Map();
  let cluster = [];
  let clusterEnd = "";
  const flush = () => {
    const lanesEnd = [];
    for (const e of cluster) {
      let lane = lanesEnd.findIndex((end) => end <= e.start);
      if (lane === -1) { lane = lanesEnd.length; lanesEnd.push(e.end); } else lanesEnd[lane] = e.end;
      result.set(e.id, { lane, lanesCount: 0 });
    }
    for (const e of cluster) result.get(e.id).lanesCount = lanesEnd.length;
    cluster = [];
  };
  for (const e of [...events].sort((a, b) => a.start.localeCompare(b.start))) {
    if (cluster.length && e.start >= clusterEnd) flush();
    cluster.push(e);
    clusterEnd = cluster.length === 1 || e.end > clusterEnd ? e.end : clusterEnd;
  }
  flush();
  return result;
}

// ---------- Détail & éléments partagés ----------

export function showEvent(e) {
  openModal(e.title, fragment(
    h("p", { class: "modal-lead" },
      badge(e.kindLabel, e.kind), " ",
      `${capitalize(fmt.dateLong(e.start))}, ${fmt.timeRange(e.start, e.end)}`),
    definitionList([
      ["Modalité", e.modality],
      ["Intervenant", e.teacher],
      ["Groupe", e.group],
      ["Semestre", e.semester],
      ["Commentaire", e.comment],
    ]),
    e.rooms.length
      ? h("div", { class: "rooms" },
          h("h3", null, "Salle"),
          e.rooms.map((r) =>
            h("div", { class: "room" },
              h("span", { class: "room-swatch", style: { background: r.color ?? "var(--line)" } }),
              h("div", null,
                h("strong", null, r.name),
                h("div", { class: "muted" }, [r.floor, r.campus].filter(Boolean).join(" · "))),
              r.coordinates
                ? h("a", {
                    class: "btn btn-sm",
                    href: `https://www.openstreetmap.org/?mlat=${r.coordinates.lat}&mlon=${r.coordinates.lng}#map=18/${r.coordinates.lat}/${r.coordinates.lng}`,
                    target: "_blank", rel: "noopener noreferrer",
                  }, icon("pin", { size: 14 }), "Plan")
                : null)))
      : null,
  ));
}

/** Élément de liste compact (accueil). */
export function eventItem(e, { now = new Date() } = {}) {
  const ongoing = new Date(e.start) <= now && new Date(e.end) > now;
  const past = new Date(e.end) <= now;
  return h("button", { class: ["event-item", `kind-${e.kind}`, past && "past"], onClick: () => showEvent(e) },
    h("div", { class: "event-time" }, h("strong", null, fmt.time(e.start)), h("span", null, fmt.time(e.end))),
    h("div", { class: "event-body" },
      h("div", { class: "event-title" }, e.title, ongoing ? badge("En cours", "good") : null,
        e.kind !== "course" ? badge(e.kindLabel, e.kind) : null),
      h("div", { class: "muted" },
        [e.rooms.map((r) => `${r.name}${r.campus ? ` (${r.campus})` : ""}`).join(", "), e.teacher, e.modality !== "Présentiel" ? e.modality : null]
          .filter(Boolean).join(" · "))));
}

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);
