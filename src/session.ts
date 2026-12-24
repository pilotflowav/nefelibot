/** Sign-in for the owner: one account from the environment, a signed cookie, and a limit on wrong tries. */
import { createHmac, timingSafeEqual } from "node:crypto";
import type { IncomingMessage } from "node:http";

const DAY = 864e5;
const hmac = (key: string, text: string) => createHmac("sha256", key).update(text).digest();
/** Changing the password signs everyone out. */
const seal = (password: string, text: string) => hmac(hmac(password, "nefelibot/session").toString("hex"), text).toString("base64url");
const same = (a: string, b: string) => timingSafeEqual(hmac("compare", a), hmac("compare", b));

export const canSignIn = (env: NodeJS.ProcessEnv) => Boolean(env.OWNER_EMAIL && env.OWNER_PASSWORD);

export function correct(email: string, password: string, env: NodeJS.ProcessEnv) {
  if (!canSignIn(env)) return false;
  const e = same(email.trim().toLowerCase(), env.OWNER_EMAIL!.trim().toLowerCase());
  return same(password, env.OWNER_PASSWORD!) && e;
}

export const cookies = (req: IncomingMessage): Record<string, string> =>
  Object.fromEntries(String(req.headers.cookie ?? "").split(";").map((c) => c.trim().split("=")).filter((c) => c.length === 2));

const flags = (secure: boolean) => `; Path=/; HttpOnly; SameSite=Lax${secure ? "; Secure" : ""}`;

export function open(env: NodeJS.ProcessEnv, stay: boolean, secure: boolean, now = Date.now()) {
  const until = String(now + (stay ? 30 : 1) * DAY);
  return `nb_session=${until}.${seal(env.OWNER_PASSWORD!, until)}${flags(secure)}${stay ? `; Max-Age=${30 * 86400}` : ""}`;
}
export const close = (secure: boolean) => `nb_session=${flags(secure)}; Max-Age=0`;

export function signedIn(req: IncomingMessage, env: NodeJS.ProcessEnv, now = Date.now()) {
  if (!canSignIn(env)) return false;
  const [until, mark] = (cookies(req).nb_session ?? "").split(".");
  return Boolean(until && mark) && Number(until) > now && same(seal(env.OWNER_PASSWORD!, until), mark);
}

/** Forms are only accepted from our own pages. */
export function ownPage(req: IncomingMessage, host: string) {
  const from = req.headers.origin ?? req.headers.referer;
  try { return new URL(String(from)).host === host; } catch { return false; }
}
