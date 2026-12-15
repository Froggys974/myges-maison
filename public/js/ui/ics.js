// Export iCalendar (RFC 5545) pour importer le planning dans Google Agenda, Outlook, etc.

const stamp = (iso) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const escapeText = (s) => String(s ?? "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Découpe les lignes à 75 octets environ (continuation par espace). */
const fold = (line) => line.match(/.{1,73}/gu)?.join("\r\n ") ?? line;

export function toIcs(events) {
  const now = stamp(new Date().toISOString());
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MyGES Lite//FR",
    "CALSCALE:GREGORIAN",
    ...events.flatMap((e) => [
      "BEGIN:VEVENT",
      `UID:${e.id}@myges-lite`,
      `DTSTAMP:${now}`,
      `DTSTART:${stamp(e.start)}`,
      `DTEND:${stamp(e.end)}`,
      `SUMMARY:${escapeText(e.kind === "course" ? e.title : `[${e.kindLabel}] ${e.title}`)}`,
      `LOCATION:${escapeText(e.rooms.map((r) => [r.name, r.campus].filter(Boolean).join(" - ")).join(", "))}`,
      `DESCRIPTION:${escapeText([e.teacher, e.modality, e.group].filter(Boolean).join("\n"))}`,
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n");
}

export function downloadIcs(events, fileName) {
  const url = URL.createObjectURL(new Blob([toIcs(events)], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
