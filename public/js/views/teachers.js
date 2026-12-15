import { api } from "../core/api.js";
import { avatar, badge, empty, pageHeader, searchBox } from "../ui/components.js";
import { fragment, h } from "../ui/dom.js";
import { fmt, normalize } from "../ui/format.js";
import { icon } from "../ui/icons.js";

export default async function teachersView({ store }) {
  const year = store.get().year;
  const [teachers, courses] = await Promise.all([api.teachers(year), api.courses(year).catch(() => [])]);

  // Jointure intervenant -> cours enseignés.
  const coursesByTeacher = new Map();
  for (const c of courses) {
    if (c.teacherId === null) continue;
    coursesByTeacher.set(c.teacherId, [...(coursesByTeacher.get(c.teacherId) ?? []), c]);
  }

  const grid = h("div", { class: "people-grid" });
  const renderGrid = (term = "") => {
    const t = normalize(term);
    const items = teachers
      .map((p) => ({ ...p, courses: coursesByTeacher.get(p.id) ?? [] }))
      .filter((p) => !t || normalize(`${p.firstName} ${p.lastName} ${p.courses.map((c) => c.name).join(" ")}`).includes(t))
      .sort((a, b) => a.lastName.localeCompare(b.lastName, "fr"));
    grid.replaceChildren(...(items.length ? items.map(teacherCard) : [empty("Aucun intervenant", "teacher")]));
  };
  renderGrid();

  return fragment(
    pageHeader("Intervenants", { subtitle: `Année ${year}-${year + 1} · ${fmt.plural(teachers.length, "intervenant")}` }),
    h("div", { class: "toolbar" }, h("span"), searchBox("Rechercher un nom ou un cours…", renderGrid)),
    grid,
  );
}

function teacherCard(p) {
  const name = `${p.firstName} ${p.lastName}`.trim();
  return h("div", { class: "person" },
    avatar(name, p.photoUrl, 52),
    h("div", { class: "person-info" },
      h("strong", null, name),
      p.email ? h("a", { href: `mailto:${p.email}` }, icon("mail", { size: 12 }), " ", p.email) : null,
      p.courses.length
        ? h("div", { class: "person-tags" }, p.courses.slice(0, 3).map((c) => badge(c.name, "accent")),
            p.courses.length > 3 ? badge(`+${p.courses.length - 3}`) : null)
        : null));
}
