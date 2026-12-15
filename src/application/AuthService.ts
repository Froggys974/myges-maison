import { AuthenticationError, ValidationError } from "./errors.ts";
import type { Authenticator, Credentials, Session, SessionStore } from "./ports.ts";

export class AuthService {
  readonly #authenticator: Authenticator;
  readonly #sessions: SessionStore;

  constructor(authenticator: Authenticator, sessions: SessionStore) {
    this.#authenticator = authenticator;
    this.#sessions = sessions;
  }

  async login(input: unknown): Promise<Session> {
    const credentials = parseCredentials(input);
    const token = await this.#authenticator.authenticate(credentials);
    return this.#sessions.create(token);
  }

  logout(sessionId: string | null): void {
    if (sessionId) this.#sessions.delete(sessionId);
  }

  /** Retourne la session active ou lève AuthenticationError. */
  require(sessionId: string | null): Session {
    const session = sessionId ? this.#sessions.find(sessionId) : null;
    if (!session) throw new AuthenticationError("Non connecté");
    return session;
  }
}

function parseCredentials(input: unknown): Credentials {
  if (typeof input !== "object" || input === null) throw new ValidationError("Requête invalide");
  const { username, password } = input as Record<string, unknown>;
  if (typeof username !== "string" || typeof password !== "string" || !username.trim() || !password) {
    throw new ValidationError("Identifiant et mot de passe requis");
  }
  if (username.length > 200 || password.length > 200) throw new ValidationError("Identifiants trop longs");
  return { username: username.trim(), password };
}
