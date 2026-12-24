/** The web server: Twilio webhook, call WebSocket, reminders and the two pages. */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { WebSocketServer } from "ws";
import { businessById, businessForNumber, BUSINESSES, LANGS, type Lang } from "./businesses.js";
import { handleCall } from "./call.js";
import { sayWhen } from "./clock.js";
import { SAY } from "./lines.js";
import { demoPage, ownerPage, rows } from "./pages.js";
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

  if (req.method !== "GET") return reply(405, "Not allowed", "text/plain");
  if (url.pathname.startsWith("/owner")) {
    // Closed unless a password is set.
    const given = Buffer.from(String(req.headers.authorization ?? "").replace("Basic ", ""), "base64").toString().split(":").slice(1).join(":");
    if (!env.OWNER_PASSWORD || given !== env.OWNER_PASSWORD) { res.setHeader("WWW-Authenticate", 'Basic realm="Nefelibot"'); return reply(401, "Password needed", "text/plain"); }
    if (url.pathname === "/owner/rows") return reply(200, await rows(b, await store(), true));
    return reply(200, await ownerPage(b, await store()));
  }
  if (url.pathname === "/rows") return reply(200, await rows(b, await store(), false));
  if (url.pathname === "/") return reply(200, await demoPage(b, await store(), env.DEMO_PHONE ?? "", env.DEMO_HINT ?? ""));
  return reply(404, "Not found", "text/plain");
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
