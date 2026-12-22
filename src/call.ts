/** One phone call: receives ConversationRelay messages and answers them. */
import type { WebSocket } from "ws";
import { BUSINESSES, businessById, LANGS, type Lang } from "./businesses.js";
import { Dialogue } from "./dialogue.js";
import { SAY } from "./lines.js";
import type { Store } from "./store.js";
import { newTalk, type Talk } from "./talk-state.js";
import { canText, LOCALE, passed, sendText } from "./twilio.js";
import { understand } from "./understand.js";

/** What the phone network sends in place of a hidden number. */
const HIDDEN = ["+266696687", "+7378742833", "+2562533", "+8656696", "+86282452253"];
const PATIENCE = 15_000;
const LONGEST = 10 * 60_000;

export function handleCall(ws: WebSocket, store: Store, env: NodeJS.ProcessEnv = process.env) {
  let d: Dialogue | null = null;
  let session = "";
  let call = "";
  let quiet: NodeJS.Timeout | undefined;
  let asked = false;
  let queue: Promise<unknown> = Promise.resolve();
  const late = setTimeout(() => ws.close(1008, "no setup"), 10_000);

  const send = (m: object) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(m));
  const say = (text: string, lang: Lang) => send({ type: "text", token: text, last: true, lang: LOCALE[lang] });
  const save = () => d && store.keepCall(session, call, d.t);
  const speaking = (text: string) => 1000 + text.length * 70;

  const listenFor = (after: string) => {
    clearTimeout(quiet);
    if (!d || d.t.over) return;
    quiet = setTimeout(() => {
      const s = SAY[d!.t.lang];
      if (asked) return hangUp(s.silent);
      asked = true;
      say(s.still, d!.t.lang);
      listenFor(s.still);
    }, PATIENCE + speaking(after));
  };
  const hangUp = (text: string) => {
    if (!d) return;
    d.t.over = true;
    say(text, d.t.lang);
    clearTimeout(quiet);
    setTimeout(() => send({ type: "end" }), speaking(text));
  };
  const speakIn = (l: Lang) => send({ type: "language", ttsLanguage: LOCALE[l], transcriptionLanguage: LOCALE[l] });

  async function setup(m: Record<string, any>) { // eslint-disable-line @typescript-eslint/no-explicit-any
    clearTimeout(late);
    session = String(m.sessionId);
    call = String(m.callSid);
    const p = m.customParameters ?? {};
    const kept = m.connectionType === "reconnect" ? await store.findCall<Talk>(session, call) : null;
    const b = businessById(kept?.business ?? p.business);
    if (!b || (!kept && !passed(env.TWILIO_AUTH_TOKEN ?? "", call, b.id, p.pass))) return ws.close(1008, "refused");
    const from = String(m.from ?? "");
    const phone = /^\+\d{8,15}$/.test(from) && !HIDDEN.includes(from) ? from : "";
    const lang = LANGS.includes(p.lang) ? (p.lang as Lang) : "en";
    d = new Dialogue(kept ?? newTalk(b.id, lang, b.voice, phone), store, undefined, canText(env) || env.SHOW_TEXTS === "1");
    if (kept) { if (kept.over) send({ type: "end" }); return listenFor(""); }
    const hello = await d.hello();
    say(hello, lang);
    for (const l of LANGS) if (l !== lang) say(SAY[l].hint, l);
    await save();
    listenFor(hello.repeat(2));
  }

  async function heard(said: string) {
    if (!d || d.t.over || !said.trim()) return;
    clearTimeout(quiet);
    asked = false;
    if (Date.now() - d.t.started > LONGEST) return hangUp(SAY[d.t.lang].limit);
    const before = d.t.lang;
    try {
      const meaning = await understand(said, { business: d.business, lang: d.t.lang, today: d.today, asking: d.t.stage });
      const { say: reply, texts } = await d.answer(said, meaning);
      if (d.t.lang !== before) speakIn(d.t.lang);
      if (d.t.over) hangUp(reply);
      else { say(reply, d.t.lang); listenFor(reply); }
      await save();
      for (const t of texts) await sendText(store, t.to, t.body, env);
    } catch (e) {
      console.error("turn", e);
      say(SAY[d.t.lang].trouble, d.t.lang);
      listenFor("");
    }
  }

  async function key(digit: string) {
    if (!d || d.t.over) return;
    asked = false;
    const n = Number(digit);
    if (n >= 1 && n <= 3) {
      if (LANGS[n - 1] === d.t.lang) return;
      const line = d.switchTo(LANGS[n - 1]);
      speakIn(d.t.lang);
      say(line, d.t.lang);
      listenFor(line);
    } else if (env.DEMO === "1" && BUSINESSES[n - 4]) {
      // On the demo line, keys 4 to 7 switch to another profession.
      d = new Dialogue(newTalk(BUSINESSES[n - 4].id, d.t.lang, d.t.voice, d.t.phone), store, undefined, canText(env) || env.SHOW_TEXTS === "1");
      const hello = await d.hello();
      say(hello, d.t.lang);
      listenFor(hello);
    }
    await save();
  }

  ws.on("message", (raw) => {
    let m: Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
    try { m = JSON.parse(raw.toString()); } catch { return; }
    queue = queue.then(() => {
      if (m.type === "setup" && !session) return setup(m);
      if (m.type === "prompt" && m.last !== false) return heard(String(m.voicePrompt ?? ""));
      if (m.type === "dtmf") return key(String(m.digit ?? ""));
      if (m.type === "error") console.error("Twilio:", m.description);
    }).catch((e) => { console.error("call", e); if (!d) ws.close(1011, "setup failed"); });
  });
  ws.on("close", () => { clearTimeout(quiet); clearTimeout(late); });
  ws.on("error", (e) => console.error("socket", e));
}
