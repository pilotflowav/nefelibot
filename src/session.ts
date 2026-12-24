/** Sign-in for the owner: one account, a signed cookie and a one-time link to choose the password. */
import { createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { IncomingMessage } from "node:http";

const DAY = 864e5;
export const SHORTEST = 10;
const hmac = (key: string, text: string) => createHmac("sha256", key).update(text).digest();
const same = (a: string, b: string) => timingSafeEqual(hmac("compare", a), hmac("compare", b));
const slow = (password: string, salt: string) => new Promise<string>((ok, no) => scrypt(password.normalize("NFKC"), salt, 32, (e, key) => (e ? no(e) : ok(key.toString("base64url")))));

/** What the database keeps instead of the password. */
export async function lock(password: string) {
  const salt = randomBytes(16).toString("base64url");
  return `${salt}.${await slow(password, salt)}`;
}

export async function correct(email: string, password: string, kept: string | null, env: NodeJS.ProcessEnv) {
  if (!kept || !env.OWNER_EMAIL) return false;
  const [salt, key] = kept.split(".");
  const fits = same(await slow(password, salt), key);
  return same(email.trim().toLowerCase(), env.OWNER_EMAIL.trim().toLowerCase()) && fits;
}

/** The key in the one-time link. Only someone who can read the server's log sees it. */
const setupKey = (env: NodeJS.ProcessEnv) => env.OWNER_EMAIL && env.TWILIO_AUTH_TOKEN ? hmac(env.TWILIO_AUTH_TOKEN, `nefelibot/setup/${env.OWNER_EMAIL}`).toString("base64url") : null;
export const setupPath = (env: NodeJS.ProcessEnv) => { const k = setupKey(env); return k && `/setup?key=${k}`; };
export const maySetUp = (key: string, env: NodeJS.ProcessEnv) => { const k = setupKey(env); return Boolean(k) && same(key, k!); };

export const cookies = (req: IncomingMessage): Record<string, string> =>
  Object.fromEntries(String(req.headers.cookie ?? "").split(";").map((c) => c.trim().split("=")).filter((c) => c.length === 2));

const flags = (secure: boolean) => `; Path=/; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;
/** A new password signs everyone out. */
const seal = (kept: string, text: string) => hmac(hmac(kept, "nefelibot/session").toString("hex"), text).toString("base64url");

export function open(kept: string, stay: boolean, secure: boolean, now = Date.now()) {
  const until = String(now + (stay ? 30 : 1) * DAY);
  return `nb_session=${until}.${seal(kept, until)}${flags(secure)}${stay ? `; Max-Age=${30 * 86400}` : ""}`;
}
export const close = (secure: boolean) => `nb_session=${flags(secure)}; Max-Age=0`;

export function signedIn(req: IncomingMessage, kept: string | null, now = Date.now()) {
  if (!kept) return false;
  const [until, mark] = (cookies(req).nb_session ?? "").split(".");
  return Boolean(until && mark) && Number(until) > now && same(seal(kept, until), mark);
}

/** Forms are only accepted from our own pages. */
export function ownPage(req: IncomingMessage, host: string) {
  const from = req.headers.origin ?? req.headers.referer;
  try { return new URL(String(from)).host === host; } catch { return false; }
}
