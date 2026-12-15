// Icônes SVG (trait 2px, style "outline"), construites via createElementNS.

const NS = "http://www.w3.org/2000/svg";

const P = (d) => ["path", { d }];
const ICONS = {
  home: [P("M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z")],
  calendar: [["rect", { x: 3, y: 4.5, width: 18, height: 16.5, rx: 2 }], P("M16 2.5v4M8 2.5v4M3 10h18")],
  chart: [P("M4 20V10M10 20V4M16 20v-7M22 20H2")],
  clock: [["circle", { cx: 12, cy: 12, r: 9 }], P("M12 7v5l3 2")],
  folder: [P("M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z")],
  book: [P("M4 19.5V5a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0-2 2zm0 0A2 2 0 0 0 6 21.5h14")],
  teacher: [["circle", { cx: 9, cy: 7, r: 3.5 }], P("M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6M15 4h6v8h-4")],
  users: [["circle", { cx: 9, cy: 8, r: 3.5 }], P("M2.5 20c0-3.5 2.9-6 6.5-6s6.5 2.5 6.5 6M16 4.5a3.5 3.5 0 0 1 0 7M18 14c2.2.6 3.5 2.8 3.5 6")],
  news: [["rect", { x: 3, y: 4, width: 18, height: 16, rx: 2 }], P("M7 8h10M7 12h10M7 16h6")],
  gift: [["rect", { x: 3, y: 8, width: 18, height: 13, rx: 1.5 }], P("M12 8v13M3 12h18M12 8s-1.5-5-4.5-5a2.5 2.5 0 0 0 0 5M12 8s1.5-5 4.5-5a2.5 2.5 0 0 1 0 5")],
  user: [["circle", { cx: 12, cy: 8, r: 4 }], P("M4 21c0-4 3.6-7 8-7s8 3 8 7")],
  logout: [P("M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10")],
  left: [P("m15 18-6-6 6-6")],
  right: [P("m9 18 6-6-6-6")],
  download: [P("M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17")],
  pin: [P("M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"), ["circle", { cx: 12, cy: 9.5, r: 2.5 }]],
  external: [P("M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5")],
  mail: [["rect", { x: 3, y: 5, width: 18, height: 14, rx: 2 }], P("m3.5 6.5 8.5 7 8.5-7")],
  search: [["circle", { cx: 11, cy: 11, r: 7 }], P("m20 20-4-4")],
  close: [P("M6 6l12 12M18 6 6 18")],
  menu: [P("M4 7h16M4 12h16M4 17h16")],
  alert: [P("M12 3 2 20h20zM12 10v4M12 17.5v.5")],
  check: [P("m5 12.5 4.5 4.5L19 7.5")],
  flag: [P("M5 21V4m0 0h11l-2 4 2 4H5")],
  file: [P("M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5")],
};

export function icon(name, { size = 18, className = "icon" } = {}) {
  const svg = document.createElementNS(NS, "svg");
  for (const [k, v] of Object.entries({
    viewBox: "0 0 24 24", width: size, height: size, fill: "none", stroke: "currentColor",
    "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round", "aria-hidden": "true", class: className,
  })) svg.setAttribute(k, String(v));
  for (const [tag, attrs] of ICONS[name] ?? []) {
    const el = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    svg.append(el);
  }
  return svg;
}
