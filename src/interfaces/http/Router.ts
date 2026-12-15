import type { IncomingMessage, ServerResponse } from "node:http";

export interface RequestContext {
  readonly req: IncomingMessage;
  readonly res: ServerResponse;
  readonly params: Readonly<Record<string, string>>;
  readonly query: URLSearchParams;
}

export type Handler = (ctx: RequestContext) => Promise<void> | void;

interface Route {
  readonly method: string;
  readonly segments: string[];
  readonly handler: Handler;
}

/** Routeur minimal : motifs du type /api/years/:year/grades. */
export class Router {
  readonly #routes: Route[] = [];

  get(pattern: string, handler: Handler): this { return this.#add("GET", pattern, handler); }
  post(pattern: string, handler: Handler): this { return this.#add("POST", pattern, handler); }
  delete(pattern: string, handler: Handler): this { return this.#add("DELETE", pattern, handler); }

  /** Retourne le handler et les paramètres, `null` si aucune route, ou "method" si le chemin existe avec une autre méthode. */
  match(method: string, pathname: string): { handler: Handler; params: Record<string, string> } | "method" | null {
    const parts = pathname.split("/").filter(Boolean);
    let pathExists = false;
    for (const route of this.#routes) {
      const params = matchSegments(route.segments, parts);
      if (!params) continue;
      if (route.method === method) return { handler: route.handler, params };
      pathExists = true;
    }
    return pathExists ? "method" : null;
  }

  #add(method: string, pattern: string, handler: Handler): this {
    this.#routes.push({ method, segments: pattern.split("/").filter(Boolean), handler });
    return this;
  }
}

function matchSegments(pattern: string[], parts: string[]): Record<string, string> | null {
  if (pattern.length !== parts.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < pattern.length; i++) {
    const p = pattern[i]!;
    const v = parts[i]!;
    if (p.startsWith(":")) {
      try { params[p.slice(1)] = decodeURIComponent(v); } catch { return null; }
    } else if (p !== v) {
      return null;
    }
  }
  return params;
}
