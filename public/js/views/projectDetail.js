import { api } from "../core/api.js";
import { avatar, badge, card, definitionList, empty, pageHeader } from "../ui/components.js";
import { fragment, h } from "../ui/dom.js";
import { fmt } from "../ui/format.js";
import { icon } from "../ui/icons.js";

export default async function projectDetailView({ params, store }) {
  const p = await api.project(params.id);
  const me = store.get().profile?.id;
  const myGroup = p.groups.find((g) => g.members.some((m) => m.id === me)) ?? null;
  const otherGroups = p.groups.filter((g) => g !== myGroup);
  const now = new Date().toISOString();
  const f = p.format;

  return fragment(
    pageHeader(p.name, {
      subtitle: [p.course, p.author && `par ${p.author}`].filter(Boolean).join(" · "),
      back: { href: "#/projets", label: "Projets" },
    }),

    h("div", { class: "grid-2" },
      card("Étapes & échéances",
        p.steps.length ? h("ol", { class: "steps" }, p.steps.map((s) => stepItem(s, myGroup, now))) : empty("Aucune étape définie")),

      h("div", { style: { display: "grid", gap: "20px", "align-content": "start" } },
        card("Modalités", definitionList([
          ["Sujet", f.subject],
          ["Groupes", f.grouping],
          ["Taille", f.groupSize.min === f.groupSize.max ? `${f.groupSize.max ?? "?"} pers.` : `${f.groupSize.min ?? "?"} à ${f.groupSize.max ?? "?"} pers.`],
          ["Présentation", [f.presentation, f.presentationDetails].filter(Boolean).join(" — ") || null],
          ["Durée", f.presentationMinutes ? `${f.presentationMinutes} min` : null],
          ["Audition", f.hearing],
          ["Travail perso.", f.personalWorkHours ? `${f.personalWorkHours} h` : null],
          ["Mis à jour", p.updatedAt ? fmt.dateTime(p.updatedAt) : null],
        ])),

        card("Documents",
          p.files.length
            ? h("ul", { class: "file-list" }, p.files.map((file) =>
                h("li", { class: "file-item" },
                  icon("file"),
                  h("div", { class: "grow" }, h("strong", null, file.title), h("small", null, `${file.fileName.split(".").pop()?.toUpperCase() ?? ""} · ajouté le ${fmt.date(file.createdAt)}`)),
                  h("a", { class: "btn btn-sm", href: api.projectFileUrl(p.id, file.id), download: "" }, icon("download", { size: 14 }), "Télécharger"))))
            : empty("Aucun document", "file")),

        card("Mon groupe",
          myGroup ? groupBlock(myGroup, me) : empty("Tu n'es inscrit dans aucun groupe pour ce projet", "users")),
      ),
    ),

    textCard("Objectifs pédagogiques", p.content.teachingGoals),
    textCard("Plan détaillé", p.content.detailedPlan),
    textCard("Références", p.content.references),
    textCard("Outils", p.content.tools),

    otherGroups.length
      ? card(`Autres groupes (${otherGroups.length})`,
          h("div", null, otherGroups.map((g) =>
            h("details", { class: "group" },
              h("summary", null, g.name, " ", h("span", { class: "muted" }, `· ${fmt.plural(g.members.length, "membre")}`),
                g.subjectValidated ? badge("Sujet validé", "good") : null),
              groupBlock(g, me)))))
      : null,

    myGroup && p.logs.some((l) => l.groupId === myGroup.id)
      ? card("Historique de mon groupe",
          h("ul", { class: "logs" }, p.logs.filter((l) => l.groupId === myGroup.id).map((l) =>
            h("li", null, h("time", null, fmt.dateTime(l.date)),
              h("div", null, h("strong", null, l.author), l.role ? h("span", { class: "muted" }, ` (${l.role})`) : null, ` — ${l.description}`)))))
      : null,
  );
}

function stepItem(s, myGroup, now) {
  const mine = myGroup ? s.submissions.filter((x) => x.groupId === myGroup.id) : [];
  const past = s.deadline && s.deadline < now;
  const state = mine.length ? "done" : past ? "late" : "todo";
  return h("li", { class: ["step", state] },
    h("span", { class: "step-dot" }),
    h("div", { class: "step-head" },
      h("strong", null, `${s.number}. ${s.type}`),
      h("span", { class: past ? "muted" : null },
        s.deadline ? `${fmt.dateTime(s.deadline)} (${fmt.relative(s.deadline)})` : "Sans date limite",
        state === "done" ? badge("Déposé", "good") : past ? badge("Clos", "neutral") : badge("À rendre", "accent"))),
    s.description ? h("p", { class: "step-desc" }, s.description) : null,
    mine.map((x) =>
      h("div", { class: "submission" }, icon("check", { size: 14 }),
        h("span", null, x.name, h("span", { class: "muted" }, ` · ${[fmt.bytes(x.sizeBytes), x.uploadedAt && fmt.dateTime(x.uploadedAt)].filter(Boolean).join(" · ")}`)))));
}

function groupBlock(g, me) {
  return fragment(
    h("div", { class: "members" }, g.members.map((m) => {
      const name = `${m.firstName} ${m.lastName}`.trim();
      return h("span", { class: ["member", m.id === me && "me"] }, avatar(name, null, 26), name, m.className ? h("small", { class: "muted" }, m.className) : null);
    })),
    definitionList([
      ["Groupe", g.name],
      ["Sujet", g.subjectValidated ? "Validé" : "Non validé"],
      ["Passage", g.presentationDate ? fmt.dateTime(g.presentationDate) : null],
      ["Commentaire", g.teacherComment],
    ]),
  );
}

const textCard = (title, text) => (text ? card(title, h("p", { class: "text-block" }, text)) : null);
