import { fileURLToPath } from "node:url";

export interface AppConfig {
  readonly port: number;
  readonly kordisApiUrl: string;
  readonly kordisAuthUrl: string;
  readonly kordisClientId: string;
  readonly publicDir: string;
  readonly secureCookies: boolean;
  readonly upstreamTimeoutMs: number;
  readonly allowedHosts: string[];
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  return {
    port: Number(env.PORT ?? 8080),
    kordisApiUrl: env.KORDIS_API_URL ?? "https://api.kordis.fr",
    kordisAuthUrl: env.KORDIS_AUTH_URL ?? "https://authentication.kordis.fr/oauth/authorize",
    kordisClientId: env.KORDIS_CLIENT_ID ?? "skolae-app",
    publicDir: env.PUBLIC_DIR ?? fileURLToPath(new URL("../public", import.meta.url)),
    secureCookies: env.SECURE_COOKIES === "true",
    upstreamTimeoutMs: Number(env.UPSTREAM_TIMEOUT_MS ?? 15_000),
    // Noms d'hôte acceptés dans l'en-tête Host (protection DNS rebinding), séparés par des virgules.
    allowedHosts: (env.ALLOWED_HOSTS ?? "localhost,127.0.0.1,[::1]").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean),
  };
}
