/** Limiteur à fenêtre fixe, par clé (ex. adresse IP). */
export class RateLimiter {
  readonly #hits = new Map<string, { count: number; resetAt: number }>();
  readonly #limit: number;
  readonly #windowMs: number;
  readonly #now: () => number;

  constructor(limit: number, windowMs: number, now: () => number = Date.now) {
    this.#limit = limit;
    this.#windowMs = windowMs;
    this.#now = now;
  }

  /** Enregistre une tentative ; retourne le nombre de secondes à attendre si la limite est dépassée, sinon 0. */
  hit(key: string): number {
    const now = this.#now();
    if (this.#hits.size > 10_000) this.#sweep(now);
    const entry = this.#hits.get(key);
    if (!entry || now >= entry.resetAt) {
      this.#hits.set(key, { count: 1, resetAt: now + this.#windowMs });
      return 0;
    }
    entry.count += 1;
    return entry.count > this.#limit ? Math.ceil((entry.resetAt - now) / 1000) : 0;
  }

  reset(key: string): void {
    this.#hits.delete(key);
  }

  #sweep(now: number): void {
    for (const [k, v] of this.#hits) if (now >= v.resetAt) this.#hits.delete(k);
  }
}
