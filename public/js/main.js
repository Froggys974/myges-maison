// Point d'entrée du front : session, coquille de l'application, routage.
import { api, onUnauthorized } from "./core/api.js";
import { navigate, resolve, route, startRouter } from "./core/router.js";
import { store } from "./core/store.js";
import { avatar, errorBox, skeleton } from "./ui/components.js";
import { h, replace } from "./ui/dom.js";
import { icon } from "./ui/icons.js";
import { loginView } from "./views/login.js";

// ---------- Navigation ----------

const NAV = [
  { section: "Scolarité" },
  { path: "/", label: "Accueil", icon: "home", load: () => import("./views/dashboard.js") },
  { path: "/planning", label: "Planning", icon: "calendar", load: () => import("./views/planning.js") },
  { path: "/notes", label: "Notes", icon: "chart", load: () => import("./views/grades.js"), yearly: true },
  { path: "/absences", label: "Absences", icon: "clock", load: () => import("./views/absences.js"), yearly: true },
  { path: "/projets", label: "Projets", icon: "folder", load: () => import("./views/projects.js"), yearly: true },
  { path: "/cours", label: "Cours", icon: "book", load: () => import("./views/courses.js"), yearly: true },
  { section: "Personnes" },
  { path: "/intervenants", label: "Intervenants", icon: "teacher", load: () => import("./views/teachers.js"), yearly: true },
  { path: "/classe", label: "Ma classe", icon: "users", load: () => import("./views/classmates.js"), yearly: true },
  { section: "Vie étudiante" },
  { path: "/actus", label: "Actualités", icon: "news", load: () => import("./views/news.js") },
  { path: "/partenaires", label: "Partenaires", icon: "gift", load: () => import("./views/partners.js") },
];

for (const item of NAV.filter((n) => n.path)) route(item.path, item.load);
route("/projets/:id", () => import("./views/projectDetail.js"));
route("/actus/:id", () => import("./views/article.js"));
route("/profil", () => import("./views/profile.js"));

// ---------- Coquille ----------

const root = document.getElementById("root");
let main;
let navLinks = [];
let renderSeq = 0;

function shell() {
  const { profile, years, year } = store.get();
  const fullName = profile ? `${profile.firstName} ${profile.lastName}` : "";

  navLinks = NAV.map((item) =>
    item.section
      ? h("div", { class: "nav-section" }, item.section)
      : h("a", { class: "nav-link", href: `#${item.path}`, dataset: { path: item.path } }, icon(item.icon), h("span", null, item.label)));

  const yearSelect = h("select", { class: "year-select", "aria-label": "Année scolaire" },
    years.map((y) => h("option", { value: y, selected: y === year }, `${y}-${y + 1}`)));
  yearSelect.addEventListener("change", () => {
    store.set({ year: Number(yearSelect.value) });
    render(resolve());
  });

  const sidebar = h("aside", { class: "sidebar", id: "sidebar" },
    h("a", { class: "brand", href: "#/" }, h("img", { src: "/favicon.svg", alt: "", width: 28, height: 28 }), h("span", null, "MyGES ", h("em", null, "Lite"))),
    h("label", { class: "year-field" }, h("span", null, "Année"), yearSelect),
    h("nav", { class: "nav", "aria-label": "Navigation principale" }, navLinks),
    h("div", { class: "sidebar-foot" },
      h("a", { class: "user-chip", href: "#/profil" }, avatar(fullName, profile?.photoUrl, 34),
        h("div", null, h("strong", null, fullName || "Mon profil"), h("small", null, profile?.studentId ?? ""))),
      h("button", { class: "btn btn-ghost btn-block", onClick: logout }, icon("logout", { size: 16 }), "Déconnexion")));

  const toggle = h("button", { class: "icon-btn menu-toggle", "aria-label": "Menu", "aria-controls": "sidebar", onClick: () => document.body.classList.toggle("nav-open") }, icon("menu"));
  const topbar = h("header", { class: "topbar" }, toggle, h("a", { class: "brand", href: "#/" }, "MyGES ", h("em", null, "Lite")));
  const scrim = h("div", { class: "scrim", onClick: () => document.body.classList.remove("nav-open") });

  main = h("main", { class: "content", id: "content", tabindex: "-1" });
  replace(root, topbar, sidebar, scrim, main);
  root.className = "app";
}

async function render(match) {
  const seq = ++renderSeq;
  if (root.className !== "app") return; // déconnecté : rien à afficher
  document.body.classList.remove("nav-open");
  if (!match) return navigate("/", { replace: true });

  const path = match.path;
  for (const link of navLinks) {
    const p = link.dataset?.path;
    if (p) link.classList.toggle("active", p === path || (p !== "/" && path.startsWith(`${p}/`)));
  }

  main.replaceChildren(skeleton(6));
  try {
    const module = await match.view();
    const node = await module.default({ params: match.params, query: match.query, store });
    if (seq !== renderSeq) return; // une navigation plus récente a eu lieu
    main.replaceChildren(node);
    document.title = `${main.querySelector("h1")?.textContent ?? "MyGES"} · MyGES Lite`;
    main.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  } catch (err) {
    if (seq !== renderSeq || err?.status === 401) return;
    main.replaceChildren(errorBox(err, () => render(resolve())));
  }
}

// ---------- Session ----------

async function bootstrap() {
  const [{ profile, schools }, years] = await Promise.all([api.profile(), api.years()]);
  store.set({ profile, schools, years, year: store.preferredYear(years) });
  shell();
  startRouterOnce();
}

let routerStarted = false;
function startRouterOnce() {
  if (routerStarted) return render(resolve());
  routerStarted = true;
  startRouter(render);
}

function showLogin(message) {
  store.reset();
  root.className = "";
  replace(root, loginView({ onSuccess: bootstrap, message }));
}

async function logout() {
  await api.logout().catch(() => {});
  showLogin();
}

onUnauthorized(() => {
  if (root.className === "app") showLogin("Ta session a expiré, reconnecte-toi.");
});

try {
  await api.session();
  await bootstrap();
} catch (err) {
  if (err?.status === 401) showLogin();
  else replace(root, h("main", { class: "login" }, errorBox(err, () => location.reload())));
}
