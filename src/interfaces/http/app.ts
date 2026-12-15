import type { IncomingMessage, ServerResponse } from "node:http";
import { AppError, AuthenticationError, ForbiddenError, NotFoundError, UpstreamError, ValidationError } from "../../application/errors.ts";
import type { AuthService } from "../../application/AuthService.ts";
import { SECURITY_HEADERS, SESSION_COOKIE, readCookie, sendJson, sessionCookie } from "./http.ts";
import type { Router } from "./Router.ts";

export interface AppOptions {
  readonly router: Router;
  readonly auth: AuthService;
  readonly serveStatic: (pathname: string, res: ServerResponse, head: boolean) => Promise<boolean>;
  readonly allowedHosts: ReadonlySet<string>;
  readonly secureCookies: boolean;
  readonly log?: (msg: string) => void;
}

const STATE_CHANGING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function createRequestHandler(opts: AppOptions) {
  const { router, auth, serveStatic, allowedHosts, secureCookies, log = console.error } = opts;

  return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) res.setHeader(k, v);

    try {
      // Protection DNS rebinding : seuls les noms d'hôte attendus sont servis.
      const host = (req.headers.host ?? "").toLowerCase();
      if (!allowedHosts.has(host.replace(/:\d+$/, ""))) return sendJson(res, 421, { error: "Hôte non autorisé" });

      const url = new URL(req.url ?? "/", "http://localhost");
      const method = req.method ?? "GET";

      // Protection CSRF : en plus du cookie SameSite=Strict, l'origine doit être la nôtre.
      if (STATE_CHANGING.has(method) && !isSameOrigin(req, host)) {
        return sendJson(res, 403, { error: "Origine refusée" });
      }

      if (url.pathname === "/healthz") return sendJson(res, 200, { status: "ok" });

      if (url.pathname.startsWith("/api/")) {
        const match = router.match(method, url.pathname);
        if (match === null) return sendJson(res, 404, { error: "Route inconnue" });
        if (match === "method") return sendJson(res, 405, { error: "Méthode non autorisée" });
        return await match.handler({ req, res, params: match.params, query: url.searchParams });
      }

      if ((method === "GET" || method === "HEAD") && (await serveStatic(url.pathname, res, method === "HEAD"))) return;
      return sendJson(res, method === "GET" || method === "HEAD" ? 404 : 405, { error: "Introuvable" });
    } catch (err) {
      handleError(err, req, res);
    }
  };

  function handleError(err: unknown, req: IncomingMessage, res: ServerResponse): void {
    if (res.headersSent) { res.destroy(); return; }
    if (err instanceof AuthenticationError) {
      // Jeton expiré côté Kordis : on invalide aussi notre session.
      auth.logout(readCookie(req, SESSION_COOKIE));
      return sendJson(res, 401, { error: err.message }, { "Set-Cookie": sessionCookie("", 0, secureCookies) });
    }
    if (err instanceof ValidationError) return sendJson(res, 400, { error: err.message });
    if (err instanceof ForbiddenError) return sendJson(res, 403, { error: err.message });
    if (err instanceof NotFoundError) return sendJson(res, 404, { error: err.message });
    if (err instanceof UpstreamError) {
      log(`[upstream] ${req.method} ${pathOnly(req.url)} : ${err.message}`);
      return sendJson(res, 502, { error: "Le service MyGES/Kordis ne répond pas correctement" });
    }
    // Erreur inattendue : on ne divulgue aucun détail au client.
    log(`[error] ${req.method} ${pathOnly(req.url)} : ${err instanceof AppError || err instanceof Error ? err.stack : String(err)}`);
    sendJson(res, 500, { error: "Erreur interne" });
  }
}

function isSameOrigin(req: IncomingMessage, host: string): boolean {
  const origin = req.headers.origin;
  if (origin) {
    try { return new URL(origin).host.toLowerCase() === host; } catch { return false; }
  }
  // Pas d'en-tête Origin (rare pour un fetch POST) : on s'appuie sur Sec-Fetch-Site si présent.
  const site = req.headers["sec-fetch-site"];
  return site === "same-origin";
}

/** Ne journalise jamais la query string (peut contenir des données). */
const pathOnly = (url: string | undefined): string => (url ?? "").split("?")[0] ?? "";
