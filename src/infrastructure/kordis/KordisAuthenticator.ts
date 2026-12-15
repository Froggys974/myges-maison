import { AuthenticationError, UpstreamError } from "../../application/errors.ts";
import type { AccessToken, Authenticator, Credentials } from "../../application/ports.ts";

const DEFAULT_TTL_S = 3600;
const MAX_TTL_S = 24 * 3600;

/**
 * Flux OAuth "implicit" utilisé par l'application mobile officielle :
 * Basic auth sur /oauth/authorize -> redirection vers une URL contenant #access_token=...
 */
export class KordisAuthenticator implements Authenticator {
  readonly #authUrl: string;
  readonly #clientId: string;
  readonly #timeoutMs: number;

  constructor(authUrl: string, clientId: string, timeoutMs: number) {
    this.#authUrl = authUrl;
    this.#clientId = clientId;
    this.#timeoutMs = timeoutMs;
  }

  async authenticate({ username, password }: Credentials): Promise<AccessToken> {
    const url = new URL(this.#authUrl);
    url.searchParams.set("response_type", "token");
    url.searchParams.set("client_id", this.#clientId);

    let res: Response;
    try {
      res = await fetch(url, {
        headers: { Authorization: `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}` },
        redirect: "manual",
        signal: AbortSignal.timeout(this.#timeoutMs),
      });
    } catch (cause) {
      throw new UpstreamError("Serveur d'authentification Kordis injoignable", { cause });
    }
    await res.body?.cancel();

    if (res.status === 401 || res.status === 403) throw new AuthenticationError("Identifiants refusés");
    const location = res.headers.get("location") ?? "";
    const params = new URLSearchParams(location.split("#")[1] ?? "");
    const token = params.get("access_token");
    if (!token || !/^[\w.\-~+/=]{10,4096}$/.test(token)) {
      if (res.status >= 500) throw new UpstreamError(`Authentification Kordis : statut ${res.status}`);
      throw new AuthenticationError("Identifiants refusés");
    }

    const ttl = Math.min(Number(params.get("expires_in")) || DEFAULT_TTL_S, MAX_TTL_S);
    return { value: token, expiresAt: Date.now() + ttl * 1000 };
  }
}
