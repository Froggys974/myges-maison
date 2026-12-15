import { AuthenticationError, ForbiddenError, NotFoundError, UpstreamError } from "../../application/errors.ts";
import type { KordisEnvelope } from "./dtos.ts";

/** Client HTTP bas niveau pour api.kordis.fr, lié à un jeton. */
export class KordisClient {
  readonly #baseUrl: string;
  readonly #token: string;
  readonly #timeoutMs: number;

  constructor(baseUrl: string, token: string, timeoutMs: number) {
    this.#baseUrl = baseUrl;
    this.#token = token;
    this.#timeoutMs = timeoutMs;
  }

  /** GET JSON et retourne le champ `result` de l'enveloppe Kordis. */
  async get<T>(path: string, query: Record<string, string | number> = {}): Promise<T> {
    const res = await this.#request(path, query, "application/json");
    let body: KordisEnvelope<T>;
    try {
      body = (await res.json()) as KordisEnvelope<T>;
    } catch (cause) {
      throw new UpstreamError("Réponse Kordis illisible", { cause });
    }
    return body.result;
  }

  /** GET binaire (téléchargement). */
  async stream(path: string): Promise<Response> {
    const res = await this.#request(path, {}, "*/*");
    if (!res.body) throw new UpstreamError("Fichier vide");
    return res;
  }

  async #request(path: string, query: Record<string, string | number>, accept: string): Promise<Response> {
    const url = new URL(path, this.#baseUrl);
    for (const [k, v] of Object.entries(query)) url.searchParams.set(k, String(v));

    let res: Response;
    try {
      res = await fetch(url, {
        headers: { Authorization: `Bearer ${this.#token}`, Accept: accept },
        redirect: "error",
        signal: AbortSignal.timeout(this.#timeoutMs),
      });
    } catch (cause) {
      throw new UpstreamError("API Kordis injoignable", { cause });
    }

    if (res.ok) return res;
    await res.body?.cancel();
    if (res.status === 401) throw new AuthenticationError("Session Kordis expirée");
    if (res.status === 403) throw new ForbiddenError("Accès refusé à cette ressource");
    if (res.status === 404) throw new NotFoundError("Ressource introuvable");
    throw new UpstreamError(`API Kordis : statut ${res.status}`);
  }
}
