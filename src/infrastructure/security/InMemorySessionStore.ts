import { createHash, randomBytes } from "node:crypto";
import type { AccessToken, Session, SessionStore } from "../../application/ports.ts";

interface Entry {
  readonly token: AccessToken;
  lastSeen: number;
}

export interface SessionStoreOptions {
  readonly idleTimeoutMs: number;
  readonly maxSessions: number;
}

/**
 * Sessions en mémoire. L'identifiant envoyé au navigateur (256 bits aléatoires) n'est jamais
 * stocké tel quel : seule son empreinte SHA-256 sert de clé.
 */
export class InMemorySessionStore implements SessionStore {
  readonly #entries = new Map<string, Entry>();
  readonly #options: SessionStoreOptions;
  readonly #now: () => number;

  constructor(options: SessionStoreOptions, now: () => number = Date.now) {
    this.#options = options;
    this.#now = now;
  }

  create(token: AccessToken): Session {
    this.purge();
    if (this.#entries.size >= this.#options.maxSessions) {
      // Évince la session la plus ancienne plutôt que de refuser (usage local).
      const oldest = [...this.#entries].sort((a, b) => a[1].lastSeen - b[1].lastSeen)[0];
      if (oldest) this.#entries.delete(oldest[0]);
    }
    const id = randomBytes(32).toString("base64url");
    this.#entries.set(hash(id), { token, lastSeen: this.#now() });
    return { id, token };
  }

  find(id: string): Session | null {
    if (!/^[\w-]{43}$/.test(id)) return null;
    const key = hash(id);
    const entry = this.#entries.get(key);
    if (!entry) return null;
    const now = this.#now();
    if (now >= entry.token.expiresAt || now - entry.lastSeen > this.#options.idleTimeoutMs) {
      this.#entries.delete(key);
      return null;
    }
    entry.lastSeen = now;
    return { id, token: entry.token };
  }

  delete(id: string): void {
    this.#entries.delete(hash(id));
  }

  purge(): void {
    const now = this.#now();
    for (const [key, e] of this.#entries) {
      if (now >= e.token.expiresAt || now - e.lastSeen > this.#options.idleTimeoutMs) this.#entries.delete(key);
    }
  }
}

const hash = (id: string): string => createHash("sha256").update(id).digest("hex");
