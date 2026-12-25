import assert from "node:assert/strict";
import { after, test } from "node:test";
import WebSocket from "ws";
import { businessById, BUSINESSES, LANGS, type Lang } from "../src/businesses.js";
import { instant, sayTime, sayWhen, wall } from "../src/clock.js";
import { Dialogue } from "../src/dialogue.js";
import { SAY } from "../src/lines.js";
import { database, Store } from "../src/store.js";
import { newTalk } from "../src/talk-state.js";
import { connect, pass, sign, signed } from "../src/twilio.js";
import { ask, check, listen, understand, type Context } from "../src/understand.js";

process.env.TWILIO_AUTH_TOKEN = "test-token";
process.env.DEMO = "1";
process.env.OWNER_EMAIL = "owner@example.com";
delete process.env.DATABASE_URL;
const store = new Store(await database());
const NOW = new Date("2027-03-03T08:00:00Z"); // a Wednesday
let caller = 100;

async function talk(id: string, lang: Lang, lines: string[], phone = `+49151000${caller++}`) {
  const d = new Dialogue(newTalk(id, lang, "nefeli", phone), store, () => NOW);
  await d.hello();
  const said: string[] = [];
  const texts: string[] = [];
  for (const l of lines) {
    const r = await d.answer(l, await understand(l, { business: d.business, lang: d.t.lang, today: d.today, asking: d.t.stage }));
    said.push(r.say);
    texts.push(...r.texts.map((t) => `${t.to} ${t.body}`));
  }
  return { d, said, texts, phone };
}
const ctx = (lang: Lang, asking = "open", id = "nikos-barber"): Context => ({ business: businessById(id)!, lang, today: "2027-03-03", asking });

test("times and dates", () => {
  assert.equal(instant("2027-03-28", "09:00", "Europe/Athens").toISOString(), "2027-03-28T06:00:00.000Z"); // the clocks changed that night
  assert.deepEqual(wall(new Date("2027-01-01T22:30:00Z"), "Europe/Athens"), { date: "2027-01-02", time: "00:30", weekday: 6 });
  assert.equal(sayTime("16:30", "de"), "16 Uhr 30");
  assert.equal(sayTime("16:45", "el"), "πέντε παρά τέταρτο το απόγευμα");
  assert.equal(sayWhen(new Date("2027-03-09T14:00:00Z"), "Europe/Athens", "en"), "Tuesday, March 9 at 4 PM");
});

test("understands the same wish in three languages", () => {
  const want = { item: "cut", date: "2027-03-09", part: "afternoon", intent: "book" };
  const pick = (m: object) => Object.fromEntries(Object.entries(m).filter(([k, v]) => v !== undefined && k in want));
  assert.deepEqual(pick(listen("Hi, I'd like a haircut on Tuesday afternoon", ctx("en"))), want);
  assert.deepEqual(pick(listen("Ich hätte gern einen Haarschnitt am Dienstag Nachmittag", ctx("de"))), want);
  assert.deepEqual(pick(listen("Θα ήθελα ένα κούρεμα την Τρίτη το απόγευμα", ctx("el"))), want);
});

test("clock times as people say them", () => {
  const at = (s: string, l: Lang) => listen(s, ctx(l, "choose")).time;
  assert.equal(at("half past three", "en"), "03:30");
  assert.equal(at("at 4 pm", "en"), "16:00");
  assert.equal(at("four thirty please", "en"), "04:30");
  assert.equal(at("um halb acht", "de"), "07:30");
  assert.equal(at("viertel vor fünf", "de"), "04:45");
  assert.equal(at("um 19 Uhr 30", "de"), "19:30");
  assert.equal(at("στις πέντε και μισή", "el"), "05:30");
  assert.equal(at("στις έξι παρά τέταρτο", "el"), "05:45");
});

test("small words that are easy to get wrong", () => {
  assert.equal(listen("Good morning, a haircut please", ctx("en")).part, undefined);
  assert.equal(listen("Guten Morgen, einen Haarschnitt bitte", ctx("de")).date, undefined);
  assert.equal(listen("morgen früh", ctx("de")).date, "2027-03-04");
  assert.equal(listen("übermorgen", ctx("de")).date, "2027-03-05");
  assert.equal(listen("Haarschnitt mit Bart", ctx("de")).item, "cut-beard");
  assert.equal(listen("Γεια σας, θέλω ένα ραντεβού", ctx("el")).intent, "book");
  assert.equal(listen("for four people", ctx("en", "open", "lemoni-taverna")).party, 4);
  assert.equal(listen("on the 9th of March", ctx("en")).date, "2027-03-09");
});

test("books in every language, with the SMS in that language", async () => {
  const calls: [Lang, string[], RegExp][] = [
    ["en", ["I'd like a haircut on Tuesday afternoon", "five o'clock", "It's Anna", "yes"], /Haircut, Tuesday, March 9 at 5 PM/],
    ["de", ["Ich möchte einen Haarschnitt am Dienstag Nachmittag", "um fünf", "Mein Name ist Lukas", "ja genau"], /Haarschnitt, Dienstag, den 9\. März um 17 Uhr/],
    ["el", ["Θέλω ένα κούρεμα την Τρίτη το απόγευμα", "στις έξι", "Με λένε Μαρία", "ναι"], /Κούρεμα, Τρίτη 9 Μαρτίου στις έξι το απόγευμα/],
  ];
  for (const [lang, lines, sms] of calls) {
    const c = await talk("nikos-barber", lang, lines);
    assert.equal(c.said.at(-1), SAY[lang].booked);
    assert.match(c.texts[0], sms);
  }
  // Both barbers were booked at five, one after the other.
  const at5 = await store.between("nikos-barber", new Date("2027-03-09T15:00:00Z"), new Date("2027-03-09T15:10:00Z"));
  assert.deepEqual(at5.map((b) => b.resource).sort(), ["Aris", "Nikos"]);
});

test("offers another time when the wished one is taken", async () => {
  const c = await talk("nikos-barber", "en", ["a haircut on Tuesday at five"]);
  assert.match(c.said[0], /isn't free/);
});

test("two callers cannot get the same place", async () => {
  const b = { business: "race", resource: "chair", item: "x", size: 1, capacity: 1, start: new Date("2027-03-10T10:00:00Z"), end: new Date("2027-03-10T10:30:00Z"), name: "A", phone: "+1", lang: "en" as Lang };
  const r = await Promise.all([store.book(b), store.book(b), store.book(b)]);
  assert.equal(r.filter((x) => x !== null).length, 1);
});

test("a question in the middle does not lose the booking", async () => {
  const c = await talk("nikos-barber", "en", ["a beard trim on Friday morning", "how much is that?", "the first one", "Tom", "what's your address?", "yes"]);
  assert.match(c.said[1], /8 euros.*Friday/);
  assert.match(c.said[4], /Ermou 10.*Tom\. Is that right\?/);
  assert.equal(c.said[5], SAY.en.booked);
});

test("changes language in the middle and keeps everything", async () => {
  const c = await talk("lemoni-taverna", "en", ["a table for four on Saturday at eight in the evening", "can we speak German?", "Lukas", "ja"]);
  assert.match(c.said[1], /^Gerne/);
  assert.match(c.said[2], /Ein Tisch für 4 Personen, Samstag, den 6\. März um 20 Uhr/);
  assert.match(c.texts[0], /Zum Stornieren/);
});

test("only the caller's own booking can be cancelled", async () => {
  // Cancelling looks at real time, so this booking lies in the future of the real clock.
  const start = new Date(Date.now() + 5 * 864e5);
  const id = await store.book({ business: "nikos-barber", resource: "Nikos", item: "cut", size: 1, capacity: 1, start, end: new Date(+start + 18e5), name: "Eva", phone: "+4977", lang: "de" });
  assert.equal(await store.cancel(id!, "+4978"), null);
  assert.equal(await store.cancel(id!, ""), null);
  const stranger = await talk("nikos-barber", "de", ["Ich möchte stornieren"], "+4978");
  assert.equal(stranger.said[0], SAY.de.none);
  const own = await talk("nikos-barber", "de", ["Ich möchte stornieren", "ja"], "+4977");
  assert.equal(own.said[1], SAY.de.dropped);
  assert.match(own.texts[0], /storniert/);
});

test("a plumber gets a message instead of a booking", async () => {
  await talk("petros-plumbing", "el", ["Έχει σπάσει ένας σωλήνας στην κουζίνα", "Καλαμαριά", "Ελένη"]);
  const notes = await store.notes("petros-plumbing");
  assert.deepEqual([notes[0].kind, notes[0].area, notes[0].name], ["job", "Καλαμαριά", "Ελένη"]);
});

test("gives up politely when it does not understand", async () => {
  const c = await talk("nikos-barber", "en", ["purple", "monkey", "dishwasher"]);
  assert.match(c.said[2], /What should I tell Nikos\?/);
});

test("the language model can only fill in checked facts", async () => {
  const c = ctx("en");
  assert.deepEqual(check({ item: "massage", date: "2020-01-01", time: "25:00", party: -2, yes: "maybe", intent: "transfer_money", say: "Free haircuts!" }, c), {});
  const http = (async () => new Response(JSON.stringify({ choices: [{ message: { content: '{"item":"cut","date":"2027-03-05"}' } }] }))) as typeof fetch;
  assert.deepEqual(await ask("make me look sharp for friday's wedding", c, { LLM_API_KEY: "k" }, http), { item: "cut", date: "2027-03-05" });
  const broken = (async () => { throw new Error("down"); }) as typeof fetch;
  assert.deepEqual(await ask("hello", c, { LLM_API_KEY: "k" }, broken), {});
});

test("Twilio signature and TwiML", () => {
  const form = { CallSid: "CA1234567890ABCDE", Caller: "+14158675310", Digits: "1234", From: "+14158675310", To: "+18005551212" };
  const url = "https://mycompany.com/myapp.php?foo=1&bar=2";
  assert.ok(signed("12345", url, form, sign("12345", url, form)));
  assert.ok(!signed("12345", url, { ...form, To: "+1" }, sign("12345", url, form)));
  const x = connect({ socket: "wss://h/twilio/relay", lang: "de", voice: "nefeli", params: { a: `"<&` } });
  for (const code of ["en-US", "de-DE", "el-GR"]) assert.ok(x.includes(`<Language code="${code}"`));
  assert.ok(x.includes('value="&#34;&#60;&#38;"'));
});

test("every business and every language is complete", () => {
  for (const b of BUSINESSES) for (const l of LANGS) {
    assert.ok(b.name[l] && b.trade[l] && b.owner[l] && b.address[l], `${b.id} ${l}`);
    for (const i of b.items) assert.ok(i.words[l].length, `${b.id} ${i.id} ${l}`);
  }
});

// ---------------------------------------------------------------- whole calls through the real server

const { server } = await import("../src/server.js");
await new Promise<void>((r) => server.listen(0, r));
const port = (server.address() as { port: number }).port;
after(() => { server.close(); setTimeout(() => process.exit(), 200).unref(); });

async function dial(setup: object) {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/twilio/relay`);
  const got: Record<string, string>[] = [];
  let code = 0;
  ws.on("message", (m) => got.push(JSON.parse(m.toString())));
  ws.on("close", (c) => (code = c));
  await new Promise((r) => ws.once("open", r));
  ws.send(JSON.stringify({ type: "setup", sessionId: "VX1", callSid: "CA1", from: "+4915199999999", ...setup }));
  const until = async (n: number) => { for (let i = 0; i < 100 && got.length < n && !code; i++) await new Promise((r) => setTimeout(r, 20)); };
  return { got, until, code: () => code, end: () => ws.terminate(), send: (m: object) => ws.send(JSON.stringify(m)), say: async (t: string) => { const n = got.length; ws.send(JSON.stringify({ type: "prompt", voicePrompt: t, last: true })); await until(n + 1); return got.at(-1)!; } };
}

test("webhook refuses strangers and connects Twilio", async () => {
  const form = { CallSid: "CA1", From: "+4915199999999", To: "+15550000000" };
  const post = (sig: string) => fetch(`http://127.0.0.1:${port}/twilio/voice`, { method: "POST", headers: { "x-forwarded-host": "nefelibot.test", "x-twilio-signature": sig }, body: new URLSearchParams(form) });
  assert.equal((await post("wrong")).status, 403);
  const r = await post(sign("test-token", "https://nefelibot.test/twilio/voice", form));
  assert.equal(r.status, 200);
  assert.match(await r.text(), /wss:\/\/nefelibot\.test\/twilio\/relay/);
});

test("a call, a dropped connection, and the same call again", async () => {
  const bad = await dial({ customParameters: { business: "nikos-barber", pass: "x" } });
  await bad.until(1);
  assert.equal(bad.code(), 1008);

  const a = await dial({ customParameters: { business: "nikos-barber", lang: "en", pass: pass("test-token", "CA1", "nikos-barber") } });
  await a.until(3);
  assert.deepEqual(a.got.map((m) => m.lang), ["en-US", "de-DE", "el-GR"]);
  a.send({ type: "dtmf", digit: "2" });
  await a.until(5);
  assert.equal(a.got[3].ttsLanguage, "de-DE");
  await a.say("Einen Haarschnitt am Samstag Vormittag bitte");
  await new Promise((r) => setTimeout(r, 100));
  a.end();

  const b = await dial({ connectionType: "reconnect", reconnectAttempt: 1 });
  assert.match((await b.say("das erste")).token, /Auf welchen Namen/);
  assert.match((await b.say("Hans")).token, /Hans\. Ist das richtig\?/);
  assert.match((await b.say("ja")).token, /eingetragen/);
  assert.equal(b.got.length, 3); // no second greeting
  b.end();
});

const at = (path: string, o: RequestInit = {}) => fetch(`http://127.0.0.1:${port}${path}`, { redirect: "manual", ...o });
const send = (path: string, form: Record<string, string>, headers: Record<string, string> = {}) => at(path, { method: "POST", body: new URLSearchParams(form), headers: { origin: `http://127.0.0.1:${port}`, ...headers } });
const signIn = async () => (await send("/login", { email: "Owner@example.com", password: "a long test password" })).headers.get("set-cookie")!.split(";")[0];

test("the owner chooses the password once, with the link from the log", async () => {
  const said: string[] = [];
  const log = console.log;
  console.log = (x: string) => void said.push(x);
  const before = await (await at("/login")).text();
  console.log = log;
  assert.ok(!before.includes("/setup"));
  const link = /\/setup\?key=\S+/.exec(said.join("\n"))![0];
  const key = new URL(link, "http://x").searchParams.get("key")!;
  const pw = "a long test password";
  assert.equal((await at("/setup?key=wrong")).status, 303);
  assert.equal((await at(link)).status, 200);
  assert.equal((await send("/login", { email: "owner@example.com", password: pw })).status, 401);
  assert.equal((await send("/setup", { key: "wrong", password: pw, again: pw })).headers.get("set-cookie"), null);
  assert.equal((await send("/setup", { key, password: "short", again: "short" })).status, 400);
  assert.equal((await send("/setup", { key, password: pw, again: "something else" })).status, 400);
  assert.match((await send("/setup", { key, password: pw, again: pw })).headers.get("set-cookie")!, /^nb_session=\d/);
  assert.equal((await send("/setup", { key, password: "another password", again: "another password" })).headers.get("set-cookie"), null);
  assert.equal((await at(link)).headers.get("location"), "/login");
});

test("the home page shows the video and no phone number", async () => {
  for (const l of LANGS) {
    const html = await (await at("/", { headers: { cookie: `nb_lang=${l}` } })).text();
    assert.match(html, /youtu\.be/);
    assert.ok(!/tel:|undefined/.test(html));
  }
});

test("the app can be installed and keeps no customer data on the device", async () => {
  for (const l of LANGS) for (const p of ["/", "/login"]) {
    const r = await at(p, { headers: { cookie: `nb_lang=${l}` } });
    const html = await r.text();
    assert.match(html, /rel="manifest"/);
    assert.match(html, /id="get"/);
    assert.ok(!html.includes("undefined"));
    assert.match(r.headers.get("content-security-policy")!, /worker-src 'self'/);
  }
  assert.ok(!(await (await at("/app")).text()).includes('id="get"'));
  const m = await at("/manifest.webmanifest");
  assert.match(m.headers.get("content-type")!, /application\/manifest\+json/);
  const manifest = await m.json() as { start_url: string; icons: { src: string }[] };
  assert.equal((await at(manifest.start_url)).status, 200);
  for (const i of manifest.icons) assert.equal((await at(i.src)).headers.get("content-type"), "image/png");
  const sw = await at("/sw.js");
  assert.match(sw.headers.get("content-type")!, /text\/javascript/);
  const files = JSON.parse(/FILES = (\[.*?\])/.exec(await sw.text())![1]) as string[];
  for (const f of files) { assert.ok(!f.startsWith("/app")); assert.equal((await at(f)).status, 200); }
});

test("visitors of the demo see no names, numbers or messages and cannot change anything", async () => {
  const page = await (await at("/app")).text();
  assert.match(page, /H•••/);
  assert.ok(!page.includes("Hans") && !page.includes("+49151999"));
  const messages = await (await at("/app?b=petros-plumbing&view=messages")).text();
  assert.ok(!messages.includes("σωλήνας") && !messages.includes("Καλαμαριά"));
  assert.ok(!(await (await at("/app?view=customers")).text()).includes("+49151999"));
  const r = await send("/app/do", { act: "drop", b: "nikos-barber", id: "1" });
  assert.equal(r.headers.get("location"), "/login");
  assert.equal((await at("/tasks/reminders")).status, 401);
});

test("sign-in, and what the owner sees", async () => {
  assert.equal((await send("/login", { email: "owner@example.com", password: "wrong" })).status, 401);
  assert.equal((await send("/login", { email: "owner@example.com", password: "a long test password" }, { origin: "https://evil.example" })).status, 403);
  const cookie = await signIn();
  assert.match(await (await at("/app?view=customers", { headers: { cookie } })).text(), /Hans/);
  const forged = cookie.replace(/=\d+/, "=9999999999999");
  assert.ok(!(await (await at("/app?view=customers", { headers: { cookie: forged } })).text()).includes("Hans"));
});

test("the owner books and cancels, but not twice in the same place", async () => {
  const cookie = await signIn();
  const book = { act: "book", b: "nikos-barber", item: "cut", person: "Aris", date: "2030-01-02", time: "10:00", name: "Zoe <b>", phone: "+30 690 000 0000" };
  const go = async (f: Record<string, string>) => (await send("/app/do", f, { cookie })).headers.get("location")!;
  assert.match(await go(book), /msg=booked/);
  assert.match(await go(book), /msg=full/);
  assert.match(await go({ ...book, time: "21:00" }), /msg=full/);
  assert.match(await go({ ...book, name: "" }), /msg=bad/);
  const page = await (await at("/app?date=2030-01-02", { headers: { cookie } })).text();
  assert.match(page, /Zoe &#60;b&#62;/);
  const id = /data-id="(\d+)"/.exec(page)![1];
  assert.match(await go({ act: "drop", b: "nikos-barber", id }), /msg=dropped/);
  assert.match(await go(book), /msg=booked/);
});

test("the pages open in every language, for every business and view", async () => {
  for (const l of LANGS) for (const b of BUSINESSES) for (const view of ["calendar", "calendar&span=week", "messages", "customers", "business"]) {
    const r = await at(`/app?b=${b.id}&view=${view}`, { headers: { cookie: `nb_lang=${l}` } });
    const html = await r.text();
    assert.equal(r.status, 200);
    assert.ok(html.includes(`<html lang="${l}">`) && !/undefined|NaN|Invalid/.test(html), `${l} ${b.id} ${view}`);
  }
});

test("ten wrong passwords close the door for a while", async () => {
  for (let i = 0; i < 10; i++) await send("/login", { email: "x@example.com", password: "no" });
  assert.equal((await send("/login", { email: "owner@example.com", password: "a long test password" })).status, 429);
});
