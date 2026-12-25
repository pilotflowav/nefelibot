/** The web server: Twilio webhook, call WebSocket, reminders and the web app. */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { WebSocketServer } from "ws";
import { businessById, businessForNumber, BUSINESSES, LANGS, type Lang } from "./businesses.js";
import { handleCall } from "./call.js";
import { instant, sayWhen, toMinutes, weekdayOf } from "./clock.js";
import { SAY } from "./lines.js";
import { appPage, homePage, loginPage, part, setupPage, VIEWS, type View, type Visit } from "./pages.js";
import { close, cookies, correct, lock, maySetUp, open, ownPage, setupPath, SHORTEST, signedIn } from "./session.js";
import { database, Store } from "./store.js";
import { connect, pass, sendText, signed, sorry } from "./twilio.js";

const env = process.env;
const store = async () => new Store(await database());

async function body(req: IncomingMessage) {
  let s = "";
  for await (const c of req) if ((s += c).length > 50_000) throw new Error("too long");
  return Object.fromEntries(new URLSearchParams(s));
}

async function route(req: IncomingMessage, res: ServerResponse) {
  const host = String(req.headers["x-forwarded-host"] ?? req.headers.host);
  const url = new URL(req.url ?? "/", env.PUBLIC_URL ?? `https://${host}`);
  const reply = (status: number, text: string, type = "text/html") => res.writeHead(status, { "Content-Type": `${type}; charset=utf-8`, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" }).end(text);
  const b = businessById(url.searchParams.get("b")) ?? businessById(env.DEFAULT_BUSINESS) ?? BUSINESSES[0];

  if (req.method === "POST" && url.pathname === "/twilio/voice") {
    if (!env.TWILIO_AUTH_TOKEN) return reply(503, "TWILIO_AUTH_TOKEN is not set", "text/plain");
    const form = await body(req);
    if (!signed(env.TWILIO_AUTH_TOKEN, url.toString(), form, String(req.headers["x-twilio-signature"] ?? ""))) return reply(403, "Not from Twilio", "text/plain");
    try {
      await (await store()).forgetCalls();
      const called = businessForNumber(form.To);
      const lang: Lang = LANGS.includes(env.DEFAULT_LANGUAGE as Lang) ? (env.DEFAULT_LANGUAGE as Lang) : "en";
      return reply(200, connect({ socket: `wss://${url.host}/twilio/relay`, lang, voice: called.voice, params: { business: called.id, lang, pass: pass(env.TWILIO_AUTH_TOKEN, form.CallSid, called.id) } }), "text/xml");
    } catch (e) {
      console.error("voice", e);
      return reply(200, sorry(), "text/xml");
    }
  }

  if (url.pathname === "/tasks/reminders") {
    if (!env.CRON_SECRET || req.headers.authorization !== `Bearer ${env.CRON_SECRET}`) return reply(401, "Not allowed", "text/plain");
    const s = await store();
    const due = await s.dueReminders();
    for (const x of due) {
      const shop = businessById(x.business)!;
      const what = shop.way === "tables" ? SAY[x.lang].table(x.size) : (shop.items.find((i) => i.id === x.item)?.words[x.lang][0] ?? "");
      await sendText(s, x.phone, SAY[x.lang].sms.soon(shop.name[x.lang], what, sayWhen(x.start, shop.zone, x.lang)));
    }
    return reply(200, String(due.length), "text/plain");
  }

  /* ---------- web app ---------- */
  const secure = !/^(localhost|127\.)/.test(host);
  const go = (to: string, cookie?: string) => { if (cookie) res.setHeader("Set-Cookie", cookie); res.writeHead(303, { Location: to, "Cache-Control": "no-store" }).end(); };
  const chosen = url.searchParams.get("lang");
  const isLang = (l: unknown): l is Lang => LANGS.includes(l as Lang);
  if (isLang(chosen)) {
    url.searchParams.delete("lang");
    return go(url.pathname + url.search, `nb_lang=${chosen}; Path=/; SameSite=Lax; Max-Age=31536000${secure ? "; Secure" : ""}`);
  }
  const saved = cookies(req).nb_lang;
  const wished = String(req.headers["accept-language"] ?? "").slice(0, 2);
  const lang: Lang = isLang(saved) ? saved : isLang(wished) ? wished : "en";
  const kept = cookies(req).nb_session || /^\/(login|setup)$/.test(url.pathname) ? await (await store()).ownerSecret() : null;
  const owner = signedIn(req, kept);
  const demo = env.DEMO === "1";
  res.setHeader("Content-Security-Policy", "default-src 'self'; script-src 'unsafe-inline'; worker-src 'self'; style-src 'unsafe-inline'; img-src 'self' data:; frame-src https://www.youtube-nocookie.com; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
  res.setHeader("Referrer-Policy", "strict-origin");

  if (req.method === "POST") {
    if (!ownPage(req, host)) return reply(403, "Please use the form on this page", "text/plain");
    const form = await body(req);
    if (url.pathname === "/logout") return go("/login", close(secure));
    if (url.pathname === "/login") {
      const s = await store();
      const who = createHash("sha256").update(String(req.headers["x-forwarded-for"] ?? req.socket.remoteAddress).split(",")[0]).digest("hex").slice(0, 24);
      const show = (error: "wrong" | "tooMany", status: number) => reply(status, loginPage(lang, url, { error, ready: Boolean(kept), demo, email: form.email }));
      if (!(await s.mayTry(who))) return show("tooMany", 429);
      if (!(await correct(form.email ?? "", form.password ?? "", kept, env))) { await s.wrongTry(who); return show("wrong", 401); }
      return go("/app", open(kept!, form.stay === "1", secure));
    }
    if (url.pathname === "/setup") {
      const key = form.key ?? "";
      if (kept || !maySetUp(key, env)) return go("/login");
      const error = (form.password ?? "").length < SHORTEST ? "short" : form.password !== form.again ? "differ" : undefined;
      if (error) return reply(400, setupPage(lang, url, key, env.OWNER_EMAIL!, error));
      const secret = await lock(form.password);
      return (await (await store()).keepOwnerSecret(secret)) ? go("/app", open(secret, true, secure)) : go("/login");
    }
    if (url.pathname === "/app/do") {
      if (!owner) return go("/login");
      return go(await change(form, lang));
    }
    return reply(404, "Not found", "text/plain");
  }

  if (req.method !== "GET" && req.method !== "HEAD") return reply(405, "Not allowed", "text/plain");
  if (url.pathname === "/") return demo ? reply(200, homePage(lang, url)) : go("/app");
  if (url.pathname === "/owner") return go("/app");
  if (url.pathname === "/login") {
    if (owner) return go("/app");
    const link = kept ? null : setupPath(env);
    const site = env.PUBLIC_URL ?? (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
    if (link) console.log(`Choose the owner's password here: ${site}${link}`);
    return reply(200, loginPage(lang, url, { ready: Boolean(kept), demo }));
  }
  if (url.pathname === "/setup") {
    const key = url.searchParams.get("key") ?? "";
    return kept || !maySetUp(key, env) ? go("/login") : reply(200, setupPage(lang, url, key, env.OWNER_EMAIL!));
  }
  if (url.pathname === "/app" || url.pathname === "/app/part") {
    if (!owner && !demo) return go("/login");
    const wish = url.searchParams.get("view") as View;
    const view = VIEWS.includes(wish) ? wish : "calendar";
    const v: Visit = { b, store: await store(), lang, url, owner, msg: url.searchParams.get("msg") ?? undefined };
    return reply(200, url.pathname === "/app" ? await appPage(v, view) : await part(v, view));
  }
  // On Vercel these files are served before the app is asked.
  const file = /^\/([a-z-]+\.(svg|png|jpg|woff2|txt|js|html|webmanifest))$/.exec(url.pathname);
  const data = file && (await readFile(`public/${file[1]}`).catch(() => null));
  if (file && data) return res.writeHead(200, { "Content-Type": { svg: "image/svg+xml", png: "image/png", jpg: "image/jpeg", woff2: "font/woff2", txt: "text/plain", js: "text/javascript", html: "text/html", webmanifest: "application/manifest+json" }[file[2] as "svg"], "Cache-Control": "public, max-age=3600" }).end(data);
  return reply(404, "Not found", "text/plain");
}

/** What the signed-in owner can change. Returns the page to show next. */
async function change(form: Record<string, string>, lang: Lang): Promise<string> {
  const b = businessById(form.b);
  const s = await store();
  const id = Number(form.id);
  if (!b) return "/app";
  const to = (msg: string, more = "") => `/app?b=${b.id}${more}&msg=${msg}`;
  if (form.act === "done" && Number.isInteger(id)) { await s.finish(b.id, id); return to("marked", "&view=messages"); }
  if (form.act === "drop" && Number.isInteger(id)) { await s.drop(b.id, id); return to("dropped"); }
  if (form.act !== "book" || b.way === "callback") return to("bad");

  const name = (form.name ?? "").trim().slice(0, 60);
  const phone = (form.phone ?? "").replace(/ /g, "");
  const item = b.way === "tables" ? b.items[0] : b.items.find((i) => i.id === form.item);
  const date = /^20\d\d-\d\d-\d\d$/.test(form.date ?? "") && !Number.isNaN(Date.parse(form.date)) ? form.date : "";
  const time = b.way === "classes" ? item?.at : form.time;
  const day = `&date=${date}`;
  const size = b.way === "tables" ? Number(form.size) : 1;
  if (!name || !item || !date || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time ?? "") || (phone && !/^\+?\d{8,15}$/.test(phone)) || !Number.isInteger(size) || size < 1 || (b.way === "tables" && size > b.largest)) return to("bad", date && day);
  const minutes = b.way === "tables" ? b.stay : item.minutes;
  const last = b.way === "tables" ? 60 : minutes;
  const fits = b.way === "classes" ? item.weekday === weekdayOf(date) : (b.hours[weekdayOf(date)] ?? []).some(([a, z]) => toMinutes(time!) >= toMinutes(a) && toMinutes(time!) + last <= toMinutes(z));
  const resource = b.way === "tables" ? "room" : b.way === "classes" ? item.id : b.people.find((p) => p.id === form.person)?.id;
  if (!fits || !resource) return to("full", day);
  const start = instant(date, time!, b.zone);
  const made = await s.book({ business: b.id, resource, item: item.id, size, capacity: b.way === "tables" ? b.seats : b.way === "classes" ? item.places! : 1, start, end: new Date(+start + minutes * 6e4), name, phone, lang });
  return to(made ? "booked" : "full", day);
}

export const server = createServer((req, res) => {
  route(req, res).catch((e) => {
    console.error(e);
    if (!res.headersSent) res.writeHead(500);
    res.end("Something went wrong");
  });
});

const sockets = new WebSocketServer({ server, maxPayload: 64 * 1024 });
sockets.on("connection", (ws) => {
  // Messages that arrive while the database opens must not be lost.
  const early: Buffer[] = [];
  const keep = (m: Buffer) => early.push(m);
  ws.on("message", keep);
  store().then((s) => {
    ws.off("message", keep);
    handleCall(ws, s);
    for (const m of early) ws.emit("message", m, false);
  }, (e) => { console.error(e); ws.close(1011, "database"); });
});

// Vercel starts the default export.
export default server;
