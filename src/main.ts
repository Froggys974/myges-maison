// Point d'entrée : assemble les couches (composition root) et démarre le serveur.
import { createServer } from "node:http";
import { AuthService } from "./application/AuthService.ts";
import { StudentService } from "./application/StudentService.ts";
import type { AccessToken } from "./application/ports.ts";
import { loadConfig } from "./config.ts";
import { KordisAuthenticator } from "./infrastructure/kordis/KordisAuthenticator.ts";
import { KordisClient } from "./infrastructure/kordis/KordisClient.ts";
import { KordisSchoolGateway } from "./infrastructure/kordis/KordisSchoolGateway.ts";
import { InMemorySessionStore } from "./infrastructure/security/InMemorySessionStore.ts";
import { RateLimiter } from "./infrastructure/security/RateLimiter.ts";
import { createRequestHandler } from "./interfaces/http/app.ts";
import { buildApiRouter } from "./interfaces/http/routes.ts";
import { createStaticHandler } from "./interfaces/http/staticFiles.ts";

const config = loadConfig();

const sessions = new InMemorySessionStore({ idleTimeoutMs: 2 * 3600_000, maxSessions: 50 });
const auth = new AuthService(
  new KordisAuthenticator(config.kordisAuthUrl, config.kordisClientId, config.upstreamTimeoutMs),
  sessions,
);
const studentServiceFor = (token: AccessToken) =>
  new StudentService(new KordisSchoolGateway(new KordisClient(config.kordisApiUrl, token.value, config.upstreamTimeoutMs)));

const router = buildApiRouter({
  auth,
  studentServiceFor,
  loginLimiter: new RateLimiter(5, 15 * 60_000),
  secureCookies: config.secureCookies,
});

const server = createServer(
  createRequestHandler({
    router,
    auth,
    serveStatic: createStaticHandler(config.publicDir),
    allowedHosts: new Set(config.allowedHosts),
    secureCookies: config.secureCookies,
  }),
);

server.headersTimeout = 15_000;
server.requestTimeout = 30_000;
server.listen(config.port, () => console.log(`MyGES Lite prêt sur http://localhost:${config.port}`));

setInterval(() => sessions.purge(), 10 * 60_000).unref();

const shutdown = () => server.close(() => process.exit(0));
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
