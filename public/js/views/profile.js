import { api } from "../core/api.js";
import { avatar, card, definitionList, pageHeader } from "../ui/components.js";
import { fragment, h } from "../ui/dom.js";
import { fmt } from "../ui/format.js";

export default async function profileView() {
  const [{ profile: p, schools }, session] = await Promise.all([api.profile(), api.session()]);
  const fullName = `${p.firstName} ${p.lastName}`.trim();
  const address = p.address
    ? [p.address.line1, p.address.line2, `${p.address.zipCode} ${p.address.city}`.trim(), p.address.country].filter(Boolean).join(", ")
    : null;

  return fragment(
    pageHeader("Mon profil"),
    card(null, h("div", { class: "profile-hero" },
      avatar(fullName, p.photoUrl, 88),
      h("div", null,
        h("h2", null, [p.civility, fullName].filter(Boolean).join(" ")),
        h("p", { class: "muted" }, `N° étudiant ${p.studentId}`),
        schools.length ? h("p", { class: "muted" }, schools.map((s) => s.description || s.code).join(" · ")) : null))),
    h("div", { class: "grid-2" },
      card("Coordonnées", definitionList([
        ["E-mail école", p.schoolEmail ? h("a", { class: "link", href: `mailto:${p.schoolEmail}` }, p.schoolEmail) : null],
        ["E-mail perso.", p.personalEmail],
        ["Téléphone", p.phone],
        ["Adresse", address],
      ])),
      card("État civil", definitionList([
        ["Date de naissance", p.birthday ? fmt.date(p.birthday) : null],
        ["Lieu de naissance", p.birthplace],
        ["Nationalité", p.nationality],
      ]))),
    card("Session", definitionList([
      ["Expire", `${fmt.dateTime(session.expiresAt)} (${fmt.relative(session.expiresAt)})`],
      ["Stockage", "Jeton conservé uniquement en mémoire du serveur local ; mot de passe jamais enregistré."],
    ])),
  );
}
