import type { IncomingMessage, ServerResponse } from "node:http";
import { ValidationError } from "../../application/errors.ts";

export const SESSION_COOKIE = "myges_sid";
const MAX_BODY_BYTES = 4 * 1024;

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  "Content-Security-Policy": [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' https: data:",
    "connect-src 'self'",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; "),
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Resource-Policy": "same-origin",
};

export function sendJson(res: ServerResponse, status: number, body: unknown, headers: Record<string, string | string[]> = {}): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store",
    ...headers,
  });
  res.end(payload);
}

export async function readJson(req: IncomingMessage): Promise<unknown> {
  if (!/^application\/json\b/i.test(req.headers["content-type"] ?? "")) {
    throw new ValidationError("Content-Type application/json attendu");
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY_BYTES) throw new ValidationError("Requête trop volumineuse");
    chunks.push(chunk as Buffer);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new ValidationError("JSON invalide");
  }
}

export function readCookie(req: IncomingMessage, name: string): string | null {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return null;
}

export function sessionCookie(value: string, maxAgeS: number, secure: boolean): string {
  return [
    `${SESSION_COOKIE}=${value}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Strict",
    `Max-Age=${Math.max(0, Math.floor(maxAgeS))}`,
    ...(secure ? ["Secure"] : []),
  ].join("; ");
}

/** En-tête Content-Disposition sûr (RFC 6266 / 5987). */
export function attachment(fileName: string): string {
  const cleaned = fileName.replace(/[\r\n"\\/]/g, "_").slice(0, 150) || "fichier";
  const ascii = cleaned.normalize("NFKD").replace(/[^\x20-\x7e]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(cleaned)}`;
}

// ---------- Validation des paramètres ----------

export function parseId(value: string | undefined, label = "identifiant"): number {
  if (!value || !/^\d{1,12}$/.test(value)) throw new ValidationError(`${label} invalide`);
  return Number(value);
}

export function parseYear(value: string | undefined): number {
  const year = parseId(value, "année");
  if (year < 2000 || year > 2100) throw new ValidationError("année invalide");
  return year;
}

export function parseDate(value: string | null, label: string): Date {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new ValidationError(`${label} : format AAAA-MM-JJ attendu`);
  const [y, m, d] = value.split("-").map(Number) as [number, number, number];
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) throw new ValidationError(`${label} invalide`);
  return date;
}

export function parsePage(value: string | null): number {
  if (value === null || value === "") return 0;
  if (!/^\d{1,4}$/.test(value)) throw new ValidationError("page invalide");
  return Number(value);
}
