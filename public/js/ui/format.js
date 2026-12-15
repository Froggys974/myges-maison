// Formatage FR des dates, nombres et durées.

const LOCALE = "fr-FR";
const df = (opts) => new Intl.DateTimeFormat(LOCALE, opts);

const F = {
  date: df({ day: "numeric", month: "short", year: "numeric" }),
  dateLong: df({ weekday: "long", day: "numeric", month: "long", year: "numeric" }),
  dayMonth: df({ weekday: "short", day: "numeric", month: "short" }),
  weekday: df({ weekday: "long" }),
  time: df({ hour: "2-digit", minute: "2-digit" }),
  dateTime: df({ day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }),
};
const rtf = new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" });
const nf = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });

const d = (iso) => (iso instanceof Date ? iso : new Date(iso));
const ok = (iso) => iso !== null && iso !== undefined && !Number.isNaN(d(iso).getTime());

export const fmt = {
  date: (iso) => (ok(iso) ? F.date.format(d(iso)) : "—"),
  dateLong: (iso) => (ok(iso) ? F.dateLong.format(d(iso)) : "—"),
  dayMonth: (iso) => (ok(iso) ? F.dayMonth.format(d(iso)) : "—"),
  weekday: (iso) => (ok(iso) ? F.weekday.format(d(iso)) : "—"),
  time: (iso) => (ok(iso) ? F.time.format(d(iso)) : "—"),
  dateTime: (iso) => (ok(iso) ? F.dateTime.format(d(iso)) : "—"),
  timeRange: (a, b) => `${fmt.time(a)} – ${fmt.time(b)}`,
  number: (n) => (typeof n === "number" ? nf.format(n) : "—"),
  grade: (n) => (typeof n === "number" ? nf.format(n) : "—"),
  bytes(n) {
    if (typeof n !== "number") return "";
    const units = ["o", "Ko", "Mo", "Go"];
    let i = 0;
    while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
    return `${nf.format(Math.round(n * 10) / 10)} ${units[i]}`;
  },
  /** "dans 3 jours", "il y a 2 heures"… */
  relative(iso, now = new Date()) {
    if (!ok(iso)) return "";
    const diff = d(iso).getTime() - now.getTime();
    const abs = Math.abs(diff);
    const [value, unit] =
      abs < 3_600_000 ? [Math.round(diff / 60_000), "minute"]
      : abs < 86_400_000 ? [Math.round(diff / 3_600_000), "hour"]
      : abs < 30 * 86_400_000 ? [Math.round(diff / 86_400_000), "day"]
      : [Math.round(diff / (30 * 86_400_000)), "month"];
    return rtf.format(value, unit);
  },
  plural: (n, one, many = `${one}s`) => `${n} ${n > 1 ? many : one}`,
};

// ---------- Dates locales (sans fuseau) ----------

export const isoDay = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export function parseIsoDay(value) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value ?? "");
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
}

export function addDays(date, n) {
  const r = new Date(date);
  r.setDate(r.getDate() + n);
  return r;
}

export function startOfWeek(date) {
  const r = new Date(date);
  r.setHours(0, 0, 0, 0);
  r.setDate(r.getDate() - ((r.getDay() + 6) % 7)); // lundi
  return r;
}

export const sameDay = (a, b) => isoDay(d(a)) === isoDay(d(b));

export function isoWeekNumber(date) {
  const t = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - yearStart) / 86_400_000 + 1) / 7);
}

export const normalize = (s) => (s ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
