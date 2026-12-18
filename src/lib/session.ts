/**
 * Signed, expiring session tokens (HMAC-SHA256 over a small JSON payload).
 * Uses Web Crypto only, so it runs in middleware (edge) and Node route handlers alike.
 */
import { SESSION_COOKIE, SESSION_TTL_SEC } from "./ops-config";

const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromB64url(s: string): Uint8Array {
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

function secret(): string | null {
  const s = process.env.SESSION_SECRET?.trim();
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV === "production") return null; // fail closed
  return "afternotes-dev-only-secret-do-not-use-in-production";
}

async function hmac(data: string, key: string): Promise<Uint8Array> {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(data)));
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

export interface Session {
  user: string;
  exp: number; // epoch seconds
}

export async function signSession(user: string, nowMs = Date.now(), ttlSec = SESSION_TTL_SEC): Promise<string> {
  const key = secret();
  if (!key) throw new Error("SESSION_SECRET must be set (16+ characters) in production");
  const payload = b64url(enc.encode(JSON.stringify({ u: user, exp: Math.floor(nowMs / 1000) + ttlSec })));
  const sig = b64url(await hmac(payload, key));
  return `${payload}.${sig}`;
}

export async function verifySession(token: string | undefined | null, nowMs = Date.now()): Promise<Session | null> {
  if (!token) return null;
  const key = secret();
  if (!key) return null;
  const [payload, sig, extra] = token.split(".");
  if (!payload || !sig || extra !== undefined) return null;
  try {
    const expected = await hmac(payload, key);
    if (!constantTimeEqual(expected, fromB64url(sig))) return null;
    const data = JSON.parse(new TextDecoder().decode(fromB64url(payload))) as { u?: string; exp?: number };
    if (typeof data.u !== "string" || typeof data.exp !== "number") return null;
    if (data.exp * 1000 <= nowMs) return null;
    return { user: data.u, exp: data.exp };
  } catch {
    return null;
  }
}

export function parseCookie(header: string | null | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > -1 && part.slice(0, i).trim() === name) return decodeURIComponent(part.slice(i + 1).trim());
  }
  return undefined;
}

export async function sessionFromCookieHeader(header: string | null | undefined): Promise<Session | null> {
  return verifySession(parseCookie(header, SESSION_COOKIE));
}

export function sessionCookieAttrs(cookiePath: string) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: cookiePath || "/",
    maxAge: SESSION_TTL_SEC,
  };
}
