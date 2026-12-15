import { readFile, realpath } from "node:fs/promises";
import type { ServerResponse } from "node:http";
import { extname, join, resolve, sep } from "node:path";

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".webmanifest": "application/manifest+json",
};

/** Sert les fichiers de `root` uniquement (pas de listing, pas de traversée, pas de fichiers cachés). */
export function createStaticHandler(root: string) {
  const base = resolve(root);
  return async (pathname: string, res: ServerResponse, head: boolean): Promise<boolean> => {
    let decoded: string;
    try { decoded = decodeURIComponent(pathname); } catch { return false; }
    if (decoded.includes("\0") || decoded.split(/[\\/]/).some((s) => s.startsWith("."))) return false;

    const ext = extname(decoded);
    const target = resolve(join(base, decoded === "/" || !ext ? "index.html" : decoded)); // routes SPA -> index.html
    if (!MIME[extname(target)]) return false;

    let file: string;
    try {
      file = await realpath(target); // résout les liens symboliques avant le contrôle
    } catch {
      return false;
    }
    if (file !== base && !file.startsWith(base + sep)) return false;

    const data = await readFile(file);
    res.writeHead(200, {
      "Content-Type": MIME[extname(file)]!,
      "Content-Length": data.length,
      "Cache-Control": extname(file) === ".html" ? "no-cache" : "public, max-age=300",
    });
    res.end(head ? undefined : data);
    return true;
  };
}
