import { api } from "../core/api.js";
import { h } from "../ui/dom.js";
import { icon } from "../ui/icons.js";

/** Écran de connexion. `onSuccess` est appelé une fois la session ouverte. */
export function loginView({ onSuccess, message }) {
  const error = h("p", { class: "form-error", role: "alert" }, message ?? "");
  const submit = h("button", { type: "submit", class: "btn btn-primary btn-block" }, "Se connecter");
  const username = h("input", { name: "username", autocomplete: "username", required: true, autofocus: true, maxlength: 200 });
  const password = h("input", { name: "password", type: "password", autocomplete: "current-password", required: true, maxlength: 200 });

  const form = h("form", { class: "login-card", novalidate: false },
    h("div", { class: "login-logo" }, h("img", { src: "/favicon.svg", alt: "", width: 44, height: 44 })),
    h("h1", null, "MyGES ", h("span", null, "Lite")),
    h("p", { class: "muted" }, "Connecte-toi avec tes identifiants MyGES habituels."),
    h("label", { class: "field" }, h("span", null, "Identifiant"), username),
    h("label", { class: "field" }, h("span", null, "Mot de passe"), password),
    submit,
    error,
    h("p", { class: "login-footnote" },
      icon("check", { size: 14 }),
      "Ton mot de passe sert uniquement à obtenir un jeton auprès de Kordis. Il n'est jamais enregistré."));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    submit.disabled = true;
    submit.textContent = "Connexion…";
    error.textContent = "";
    try {
      await api.login(username.value.trim(), password.value);
      password.value = "";
      await onSuccess();
    } catch (err) {
      error.textContent = err.status === 401 ? "Identifiant ou mot de passe incorrect." : err.message;
      password.select();
    } finally {
      submit.disabled = false;
      submit.textContent = "Se connecter";
    }
  });

  return h("main", { class: "login" }, form);
}
