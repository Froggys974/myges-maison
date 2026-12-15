import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import type { ReadableStream as NodeReadableStream } from "node:stream/web";
import type { AuthService } from "../../application/AuthService.ts";
import type { StudentService } from "../../application/StudentService.ts";
import type { AccessToken } from "../../application/ports.ts";
import type { RateLimiter } from "../../infrastructure/security/RateLimiter.ts";
import {
  SESSION_COOKIE, attachment, parseDate, parseId, parsePage, parseYear, readCookie, readJson, sendJson, sessionCookie,
} from "./http.ts";
import { Router, type RequestContext } from "./Router.ts";

export interface ApiDependencies {
  readonly auth: AuthService;
  readonly studentServiceFor: (token: AccessToken) => StudentService;
  readonly loginLimiter: RateLimiter;
  readonly secureCookies: boolean;
}

type StudentHandler = (ctx: RequestContext, student: StudentService) => Promise<void>;

export function buildApiRouter(deps: ApiDependencies): Router {
  const { auth, studentServiceFor, loginLimiter, secureCookies } = deps;

  /** Exige une session valide et fournit le service lié au jeton. */
  const authed = (handler: StudentHandler) => async (ctx: RequestContext) => {
    const session = auth.require(readCookie(ctx.req, SESSION_COOKIE));
    await handler(ctx, studentServiceFor(session.token));
  };
  /** Raccourci pour les routes qui renvoient simplement du JSON. */
  const json = (load: (ctx: RequestContext, s: StudentService) => Promise<unknown>) =>
    authed(async (ctx, s) => sendJson(ctx.res, 200, await load(ctx, s)));

  return new Router()
    // ----- Session -----
    .post("/api/session", async ({ req, res }) => {
      const ip = req.socket.remoteAddress ?? "unknown";
      const retryAfter = loginLimiter.hit(ip);
      if (retryAfter > 0) {
        return sendJson(res, 429, { error: `Trop de tentatives, réessaie dans ${retryAfter} s` }, { "Retry-After": String(retryAfter) });
      }
      const session = await auth.login(await readJson(req));
      loginLimiter.reset(ip);
      const maxAge = (session.token.expiresAt - Date.now()) / 1000;
      sendJson(res, 201, { expiresAt: new Date(session.token.expiresAt).toISOString() }, {
        "Set-Cookie": sessionCookie(session.id, maxAge, secureCookies),
      });
    })
    .get("/api/session", ({ req, res }) => {
      const session = auth.require(readCookie(req, SESSION_COOKIE));
      sendJson(res, 200, { expiresAt: new Date(session.token.expiresAt).toISOString() });
    })
    .delete("/api/session", ({ req, res }) => {
      auth.logout(readCookie(req, SESSION_COOKIE));
      res.writeHead(204, { "Set-Cookie": sessionCookie("", 0, secureCookies), "Cache-Control": "no-store" }).end();
    })

    // ----- Vue d'ensemble & identité -----
    .get("/api/dashboard", json((_, s) => s.dashboard()))
    .get("/api/profile", json(async (_, s) => {
      const [profile, schools] = await Promise.all([s.profile(), s.schools()]);
      return { profile, schools };
    }))
    .get("/api/years", json((_, s) => s.years()))

    // ----- Planning -----
    .get("/api/schedule", json(({ query }, s) =>
      s.schedule(parseDate(query.get("from"), "from"), parseDate(query.get("to"), "to"))))

    // ----- Scolarité (par année) -----
    .get("/api/years/:year/grades", json(({ params }, s) => s.gradeReport(parseYear(params.year))))
    .get("/api/years/:year/absences", json(({ params }, s) => s.absenceReport(parseYear(params.year))))
    .get("/api/years/:year/courses", json(({ params }, s) => s.courses(parseYear(params.year))))
    .get("/api/years/:year/teachers", json(({ params }, s) => s.teachers(parseYear(params.year))))
    .get("/api/years/:year/classes", json(({ params }, s) => s.classes(parseYear(params.year))))
    .get("/api/years/:year/projects", json(({ params }, s) => s.projects(parseYear(params.year))))

    // ----- Détails -----
    .get("/api/courses/:id", json(({ params }, s) => s.course(parseId(params.id))))
    .get("/api/classes/:id/students", json(({ params }, s) => s.classmates(parseId(params.id))))
    .get("/api/projects/:id", json(({ params }, s) => s.project(parseId(params.id))))
    .get("/api/projects/:id/files/:fileId", authed(async ({ params, res }, s) => {
      const file = await s.projectFile(parseId(params.id), parseId(params.fileId));
      res.writeHead(200, {
        "Content-Type": file.contentType,
        "Content-Disposition": attachment(file.fileName),
        "Cache-Control": "private, no-store",
        ...(file.contentLength ? { "Content-Length": String(file.contentLength) } : {}),
      });
      await pipeline(Readable.fromWeb(file.body as NodeReadableStream<Uint8Array>), res);
    }))
    .get("/api/deadlines", json((_, s) => s.deadlines()))

    // ----- Vie étudiante -----
    .get("/api/news", json(({ query }, s) => s.news(parsePage(query.get("page")))))
    .get("/api/news/:id", json(({ params }, s) => s.article(parseId(params.id))))
    .get("/api/banners", json((_, s) => s.banners()))
    .get("/api/partners", json((_, s) => s.partners()));
}
