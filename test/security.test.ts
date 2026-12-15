// Tests d'intrusion contre le vrai serveur HTTP, branché sur un faux Kordis (aucun appel réseau externe).
import assert from "node:assert/strict";
import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { createServer, request, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { AuthService } from "../src/application/AuthService.ts";
import { AuthenticationError } from "../src/application/errors.ts";
import type { Authenticator, SchoolGateway } from "../src/application/ports.ts";
import { StudentService } from "../src/application/StudentService.ts";
import { InMemorySessionStore } from "../src/infrastructure/security/InMemorySessionStore.ts";
import { RateLimiter } from "../src/infrastructure/security/RateLimiter.ts";
import { createRequestHandler } from "../src/interfaces/http/app.ts";
import { buildApiRouter } from "../src/interfaces/http/routes.ts";
import { createStaticHandler } from "../src/interfaces/http/staticFiles.ts";

const KORDIS_TOKEN = "tok_alice_0123456789";

const fakeAuth: Authenticator = {
  async authenticate({ username, password }) {
    if (username === "alice" && password === "secret") return { value: KORDIS_TOKEN, expiresAt: Date.now() + 3600_000 };
    throw new AuthenticationError("Identifiants refusés");
  },
};

/** Faux Kordis : le projet 1 contient uniquement le fichier 10. */
const fakeGateway = {
  grades: async () => [],
  project: async (id: number) => ({ id, files: [{ id: 10, title: "Sujet", fileName: "sujet.pdf", createdAt: null }] }),
  projectFile: async () => ({ fileName: "Sujet.pdf", contentType: "application/pdf", contentLength: 3, body: new Blob(["pdf"]).stream() }),
} as unknown as SchoolGateway;

let server: Server;
let base = "";
let session = ""; // cookie "myges_sid=..."

const send = (path: string, init: RequestInit = {}) => fetch(`${base}${path}`, init);
const authed = (path: string, init: RequestInit = {}) =>
  send(path, { ...init, headers: { Cookie: session, ...(init.headers as Record<string, string>) } });
const login = (body: unknown, headers: Record<string, string> = {}) =>
  send("/api/session", { method: "POST", headers: { "Content-Type": "application/json", Origin: base, ...headers }, body: JSON.stringify(body) });

before(async () => {
  const root = await mkdtemp(join(tmpdir(), "myges-"));
  const publicDir = join(root, "public");
  await mkdir(publicDir);
  await writeFile(join(publicDir, "index.html"), "<!doctype html><title>ok</title>");
  await writeFile(join(root, "secret.txt"), "TOP SECRET"); // hors du dossier servi

  const auth = new AuthService(fakeAuth, new InMemorySessionStore({ idleTimeoutMs: 60_000, maxSessions: 10 }));
  const router = buildApiRouter({
    auth, studentServiceFor: () => new StudentService(fakeGateway), loginLimiter: new RateLimiter(5, 60_000), secureCookies: false,
  });
  server = createServer(createRequestHandler({
    router, auth, serveStatic: createStaticHandler(publicDir),
    allowedHosts: new Set(["127.0.0.1"]), secureCookies: false, log: () => {},
  }));
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => new Promise<void>((r) => server.close(() => r())));

describe("authentification & session", () => {
  test("API sans session ou avec un cookie forgé : 401", async () => {
    assert.equal((await send("/api/years/2025/grades")).status, 401);
    for (const forged of ["A".repeat(43), "../../etc/passwd", "' OR 1=1 --"]) {
      const res = await send("/api/years/2025/grades", { headers: { Cookie: `myges_sid=${encodeURIComponent(forged)}` } });
      assert.equal(res.status, 401, forged);
    }
  });

  test("connexion : cookie HttpOnly + SameSite=Strict, le jeton Kordis ne sort jamais du serveur", async () => {
    const res = await login({ username: "alice", password: "secret" });
    assert.equal(res.status, 201);
    const setCookie = res.headers.get("set-cookie") ?? "";
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Strict/);
    assert.doesNotMatch(setCookie + (await res.text()), new RegExp(KORDIS_TOKEN));
    session = setCookie.split(";")[0]!;
    assert.equal((await authed("/api/years/2025/grades")).status, 200);
  });

  test("CSRF : requête d'une autre origine, sans origine ou en formulaire HTML : refusée", async () => {
    assert.equal((await login({ username: "alice", password: "secret" }, { Origin: "https://evil.example" })).status, 403);
    const noOrigin = await send("/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
    assert.equal(noOrigin.status, 403);
    const form = await send("/api/session", {
      method: "POST", headers: { Origin: base, "Content-Type": "application/x-www-form-urlencoded" }, body: "username=alice&password=secret",
    });
    assert.equal(form.status, 400);
    // Déconnexion forcée depuis un site tiers : refusée, la session reste valide.
    assert.equal((await authed("/api/session", { method: "DELETE", headers: { Origin: "https://evil.example" } })).status, 403);
    assert.equal((await authed("/api/session")).status, 200);
  });
});

describe("entrées malveillantes", () => {
  test("paramètres injectés dans l'URL : 400", async () => {
    for (const path of ["/api/years/2025;DROP/grades", "/api/years/20251/grades", "/api/years/-1/grades", "/api/projects/1e3", "/api/schedule?from=2026-02-31&to=2026-03-01", "/api/news?page=../../x"]) {
      assert.equal((await authed(path)).status, 400, path);
    }
  });

  test("téléchargement d'un fichier n'appartenant pas au projet (IDOR) : 404", async () => {
    assert.equal((await authed("/api/projects/1/files/999")).status, 404);
    const ok = await authed("/api/projects/1/files/10");
    assert.equal(ok.status, 200);
    assert.match(ok.headers.get("content-disposition") ?? "", /^attachment;/);
  });

  test("traversée de répertoires et fichiers cachés : rien ne fuit", async () => {
    for (const path of ["/../secret.txt", "/%2e%2e/secret.txt", "/..%2fsecret.txt", "/%2e%2e%5csecret.txt", "/.env", "/%00index.html"]) {
      const res = await send(path);
      assert.doesNotMatch(await res.text(), /TOP SECRET/, path);
      assert.equal(res.status, 404, path);
    }
  });

  test("DNS rebinding : Host inconnu refusé (421)", async () => {
    // fetch() ignore l'en-tête Host : on passe par node:http pour l'envoyer réellement.
    const status = await new Promise<number>((resolve, reject) => {
      const url = new URL(base);
      request({ host: url.hostname, port: url.port, path: "/", headers: { Host: "attacker.example" } }, (res) => {
        res.resume();
        resolve(res.statusCode ?? 0);
      }).on("error", reject).end();
    });
    assert.equal(status, 421);
  });

  test("corps trop volumineux : 400", async () => {
    assert.equal((await login({ username: "a".repeat(10_000), password: "x" })).status, 400);
  });
});

describe("durcissement", () => {
  test("en-têtes de sécurité sur toutes les réponses (page, API, 404)", async () => {
    for (const path of ["/", "/api/years/2025/grades", "/nope.php"]) {
      const h = (await send(path)).headers;
      assert.match(h.get("content-security-policy") ?? "", /script-src 'self'/, path);
      assert.match(h.get("content-security-policy") ?? "", /frame-ancestors 'none'/, path);
      assert.equal(h.get("x-content-type-options"), "nosniff", path);
      assert.equal(h.get("x-frame-options"), "DENY", path);
    }
  });

  test("déconnexion : l'ancien cookie devient inutilisable", async () => {
    const logout = await authed("/api/session", { method: "DELETE", headers: { Origin: base } });
    assert.equal(logout.status, 204);
    assert.equal((await authed("/api/years/2025/grades")).status, 401);
  });

  test("force brute : blocage (429) après 5 échecs, même avec un X-Forwarded-For usurpé", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) {
      statuses.push((await login({ username: "alice", password: `bad${i}` }, { "X-Forwarded-For": `10.0.0.${i}` })).status);
    }
    // Toute tentative invalide compte (y compris celles des tests précédents) : au plus 5 essais avant blocage,
    // puis blocage durable ; l'en-tête X-Forwarded-For n'a aucun effet.
    const firstBlocked = statuses.indexOf(429);
    assert.ok(firstBlocked > 0 && firstBlocked <= 5, statuses.join(","));
    assert.ok(statuses.slice(firstBlocked).every((s) => s === 429), statuses.join(","));
    assert.ok(statuses.slice(0, firstBlocked).every((s) => s === 401), statuses.join(","));
  });
});
