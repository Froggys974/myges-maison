import type { EventKind, ScheduleEvent } from "./models.ts";

const KIND_RULES: ReadonlyArray<[RegExp, EventKind]> = [
  [/examen|partiel|contr[oô]le|qcm/i, "exam"],
  [/soutenance|oral|jury/i, "defense"],
  [/cours|td|tp|atelier|workshop|conf[ée]rence/i, "course"],
];

export function classifyEvent(type: string | null | undefined): EventKind {
  if (!type) return "other";
  return KIND_RULES.find(([re]) => re.test(type))?.[1] ?? "other";
}

export const byStart = (a: ScheduleEvent, b: ScheduleEvent): number => a.start.localeCompare(b.start);

/** Intervalle [début du jour, début du lendemain[ pour une date donnée, en heure locale du serveur. */
export function dayRange(date: Date): { from: Date; to: Date } {
  const from = new Date(date);
  from.setHours(0, 0, 0, 0);
  const to = new Date(from);
  to.setDate(to.getDate() + 1);
  return { from, to };
}
